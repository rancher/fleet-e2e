/*
Copyright © 2026 SUSE LLC

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at
    http://www.apache.org/licenses/LICENSE-2.0
Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

// Package backend_test contains the backend (non-UI) Fleet tests.
// Labels select the deployment mode: "standalone" (Fleet without Rancher) and "rancher".
package backend_test

import (
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
	. "github.com/rancher-sandbox/qase-ginkgo"

	"github.com/rancher/fleet/e2e/testenv"
	fleet "github.com/rancher/fleet/pkg/apis/fleet.cattle.io/v1alpha1"
)

const fleetSystemNamespace = "cattle-fleet-system"

// longTimeout and pollingInterval match testenv.LongTimeout and testenv.PollingInterval,
// which Fleet 0.14 does not have.
const (
	longTimeout     = 10 * time.Minute
	pollingInterval = 2 * time.Second
)

var (
	env            *testenv.Env
	dsClusterCount int
	testCaseID     int64
)

func TestBackend(t *testing.T) {
	RegisterFailHandler(testenv.FailAndGather)
	RunSpecs(t, "Fleet Backend Test Suite")
}

// backendAssetPath returns the path to an asset owned by this repository.
func backendAssetPath(p ...string) string {
	return filepath.Join(append([]string{"..", "assets", "backend"}, p...)...)
}

// readyClusters returns how many Fleet clusters in the namespace report all their bundles ready.
func readyClusters(namespace string) (int, error) {
	out, err := env.Kubectl.Context(env.Upstream).Namespace(namespace).Get("clusters.fleet.cattle.io", "-o", "json")
	if err != nil {
		return 0, fmt.Errorf("%w: %s", err, out)
	}
	list := &fleet.ClusterList{}
	if err := env.Unmarshal(out, list); err != nil {
		return 0, err
	}
	ready := 0
	for _, c := range list.Items {
		parts := strings.Split(c.Status.Display.ReadyBundles, "/")
		if len(parts) == 2 && parts[0] != "0" && parts[0] == parts[1] {
			ready++
		}
	}
	return ready, nil
}

var _ = BeforeSuite(func() {
	SetDefaultEventuallyTimeout(testenv.Timeout)
	SetDefaultEventuallyPollingInterval(pollingInterval)

	// Fleet test helpers resolve their assets relative to the working directory,
	// so the Fleet checkout root must be given as a relative path.
	fleetRepoDir := os.Getenv("FLEET_REPO_DIR")
	Expect(fleetRepoDir).ToNot(BeEmpty(), "FLEET_REPO_DIR must point to a rancher/fleet checkout")
	absFleetRepoDir, err := filepath.Abs(fleetRepoDir)
	Expect(err).ToNot(HaveOccurred())
	cwd, err := os.Getwd()
	Expect(err).ToNot(HaveOccurred())
	relFleetRepoDir, err := filepath.Rel(cwd, absFleetRepoDir)
	Expect(err).ToNot(HaveOccurred())
	testenv.SetRoot(relFleetRepoDir)

	env = testenv.New()

	if v := os.Getenv("FLEET_E2E_DS_CLUSTER_COUNT"); v != "" {
		dsClusterCount, err = strconv.Atoi(v)
		Expect(err).ToNot(HaveOccurred(), "FLEET_E2E_DS_CLUSTER_COUNT must be a number")
	}

	By("Checking the Fleet controller is available", func() {
		Eventually(func() string {
			out, _ := env.Kubectl.Context(env.Upstream).Namespace(fleetSystemNamespace).Get(
				"deployment", "fleet-controller", "-o", "jsonpath={.status.availableReplicas}")
			return out
		}).ShouldNot(Or(BeEmpty(), Equal("0")))
	})

	By("Checking the local cluster is ready", func() {
		Eventually(func() (int, error) {
			return readyClusters(env.Namespace)
		}).Should(Equal(1))
	})

	if dsClusterCount > 0 {
		By(fmt.Sprintf("Checking the %d downstream cluster(s) are ready", dsClusterCount), func() {
			Eventually(func() (int, error) {
				return readyClusters(env.ClusterRegistrationNamespace)
			}, longTimeout).Should(Equal(dsClusterCount))
		})
	}
})

var _ = ReportBeforeEach(func(report SpecReport) {
	// Reset case ID
	testCaseID = -1
})

var _ = ReportAfterEach(func(report SpecReport) {
	// Add result in Qase if asked
	Qase(testCaseID, report)
})
