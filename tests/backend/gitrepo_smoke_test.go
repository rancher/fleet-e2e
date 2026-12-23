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

package backend_test

import (
	"fmt"
	"math/rand"
	"os"
	"path/filepath"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"

	"github.com/rancher/fleet/e2e/testenv"
	"github.com/rancher/fleet/e2e/testenv/kubectl"
	fleet "github.com/rancher/fleet/pkg/apis/fleet.cattle.io/v1alpha1"
)

// gitRepoReadyBundleDeployments returns the "ready/total" bundle deployments of a GitRepo.
func gitRepoReadyBundleDeployments(k kubectl.Command, name string) string {
	out, err := k.Get("gitrepo", name, "-o", "json")
	if err != nil {
		return ""
	}
	gitrepo := &fleet.GitRepo{}
	if err := env.Unmarshal(out, gitrepo); err != nil {
		return ""
	}
	return gitrepo.Status.Display.ReadyBundleDeployments
}

var _ = Describe("Backend smoke: GitRepo from a public repository", Label("smoke", "standalone", "rancher"), func() {
	var (
		k               kubectl.Command
		name            string
		targetNamespace string

		r = rand.New(rand.NewSource(GinkgoRandomSeed()))
	)

	BeforeEach(func() {
		name = testenv.AddRandomSuffix("backend-smoke", r)
		targetNamespace = testenv.NewNamespaceName("backend-smoke", r)
	})

	It("deploys to the local cluster", func() {
		k = env.Kubectl.Context(env.Upstream).Namespace(env.Namespace)

		// testenv.CreateGitRepo resolves the asset path twice, which only works when
		// the Fleet checkout sits next to this repository. ApplyTemplate resolves it once.
		err := testenv.ApplyTemplate(k, "gitrepo-template.yaml", testenv.GitRepoData{
			Name:            name,
			TargetNamespace: targetNamespace,
			Branch:          "master",
			Paths:           []string{"simple"},
		})
		Expect(err).ToNot(HaveOccurred())
		DeferCleanup(func() {
			out, err := k.Delete("gitrepo", name)
			Expect(err).ToNot(HaveOccurred(), out)
		})

		Eventually(func() string {
			return gitRepoReadyBundleDeployments(k, name)
		}).Should(Equal("1/1"))

		Eventually(func() string {
			out, _ := env.Kubectl.Context(env.Upstream).Namespace(targetNamespace).Get("configmaps")
			return out
		}).Should(ContainSubstring("simple-config"))
	})

	It("deploys to all downstream clusters", func() {
		if dsClusterCount == 0 {
			Skip("FLEET_E2E_DS_CLUSTER_COUNT is 0, no downstream cluster to target")
		}
		k = env.Kubectl.Context(env.Upstream).Namespace(env.ClusterRegistrationNamespace)

		tmpdir := GinkgoT().TempDir()
		manifest := filepath.Join(tmpdir, "gitrepo.yaml")
		err := testenv.Template(manifest, backendAssetPath("gitrepo-all-downstreams.yaml"), map[string]string{
			"Name":            name,
			"TargetNamespace": targetNamespace,
		})
		Expect(err).ToNot(HaveOccurred())
		out, err := k.Apply("-f", manifest)
		Expect(err).ToNot(HaveOccurred(), out)
		DeferCleanup(func() {
			out, err := k.Delete("gitrepo", name)
			Expect(err).ToNot(HaveOccurred(), out)
		})

		expected := fmt.Sprintf("%d/%d", dsClusterCount, dsClusterCount)
		Eventually(func() string {
			return gitRepoReadyBundleDeployments(k, name)
		}, longTimeout).Should(Equal(expected))

		// The workload itself is only checked where a downstream kube context is given.
		if os.Getenv("FLEET_E2E_CLUSTER_DOWNSTREAM") != "" {
			Eventually(func() string {
				out, _ := env.Kubectl.Context(env.Downstream).Namespace(targetNamespace).Get("configmaps")
				return out
			}).Should(ContainSubstring("simple-config"))
		}
	})
})
