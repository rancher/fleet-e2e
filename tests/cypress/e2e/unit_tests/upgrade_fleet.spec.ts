/*
Copyright © 2023 - 2026 SUSE LLC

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

import 'cypress/support/commands';
import { isRancherVersionAtLeast } from 'cypress/support/commands';

export const branch = 'master';
export const upgrade = Cypress.expose('upgrade') === 'true';

beforeEach(() => {
  cy.login();
  cy.visit('/');
  // 2.16 shows a "What's new in this release" modal after the upgrade; close it if it appears.
  cy.closeWelcomeModalIfPresent();
});

Cypress.config();
describe('Test Fleet deployment on PRIVATE repos with SSH auth', { tags: '@upgrade' }, () => {
  it(
    qase(157, `FLEET-157: Test to install "NGINX" app using "SSH" auth on "GitLab" PRIVATE repository`),
    { tags: '@fleet-157', retries: 1 },
    () => {
      const repoName = 'default-cluster-fleet-157';
      const gitAuthType = 'ssh';
      const userOrPublicKey = Cypress.expose('rsa_public_key_qa');
      const pwdOrPrivateKey = Cypress.expose('rsa_private_key_qa');
      const repoUrl = 'git@gitlab.com:fleetqa/fleet-qa-examples.git';
      const appName = 'nginx-keep';
      const branch = 'main';
      const path = 'nginx';
      const clusterName = 'imported-0';

      if (upgrade) {
        cy.checkGitRepoAfterUpgrade(repoName, 'fleet-default');
      } else {
        cy.continuousDeliveryMenuSelection();
        cy.fleetNamespaceToggle('fleet-default');
        cy.addFleetGitRepo({
          repoName,
          repoUrl,
          branch,
          path,
          gitAuthType,
          userOrPublicKey,
          pwdOrPrivateKey,
        });
        cy.clickButton('Create');
      }
      cy.verifyTableRow(0, 'Active'); // Implicit wait due to https://github.corancher/dashboard/issues/12502
      cy.contains('0/0', { timeout: 20000 }).should('not.exist');
      cy.checkGitRepoStatus(repoName, '1 / 1');
      cy.checkApplicationStatus(appName, clusterName);
    },
  );
});

describe('Test Fleet deployment on PUBLIC repos', { tags: '@upgrade' }, () => {
  it(qase(158, 'FLEET-158: Deploy application to local cluster'), { tags: '@fleet-158', retries: 1 }, () => {
    const path = 'simple';
    const repoUrl = 'https://github.com/rancher/fleet-examples';
    const repoName = 'local-cluster-fleet-158';
    cy.log('===========================');
    cy.log('Cluster Upgraded: ' + upgrade);
    cy.log('===========================');

    if (upgrade) {
      cy.checkGitRepoAfterUpgrade(repoName, 'fleet-local');
    } else {
      cy.continuousDeliveryMenuSelection();
      cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
      // Adding check validate "Edit as Yaml" works
      cy.clickButton('Edit as YAML');
      cy.contains('apiVersion: fleet.cattle.io/v1alpha1').should('be.visible');
      cy.clickButton('Create');
    }
    cy.checkGitRepoStatus(repoName, '1 / 1', '6 / 6');
    cy.verifyTableRow(1, 'Service', 'frontend');
    cy.verifyTableRow(3, 'Service', 'redis-master');
    cy.verifyTableRow(5, 'Service', 'redis-slave');
  });
});

// Managed-by labels exist since Rancher 2.16: absent before the upgrade, added after a Force Update.
// Runs before the upgrade only on < 2.16, and after it only on 2.16+.
if (upgrade === isRancherVersionAtLeast(16)) {
  describe('Test resources deployed before the upgrade get managed-by labels', { tags: '@upgrade' }, () => {
    it(
      qase(501, 'Fleet-501: Test resources deployed before the upgrade carry managed-by labels after a Force Update'),
      { tags: '@fleet-501' },
      () => {
        // Reuses the GitRepo deployed before the upgrade by Fleet-158 (@fleet-158 must run first).
        const repoName = 'local-cluster-fleet-158';

        if (upgrade) {
          cy.checkGitRepoAfterUpgrade(repoName, 'fleet-local');
          cy.open3dotsMenu(repoName, 'Force Update');
          cy.checkGitRepoStatus(repoName, '1 / 1', '6 / 6');
          cy.checkManagedByLabels({
            resourceName: 'frontend',
            kind: 'gitrepo',
            name: repoName,
            namespace: 'fleet-local',
          });
        } else {
          cy.accesMenuSelection('local', 'Workloads', 'Deployments');
          cy.nameSpaceMenuToggle('All Namespaces');
          cy.checkAnnotationInYaml('frontend', 'fleet.cattle.io/managed-by-kind', false);
        }
      },
    );
  });
}

describe('Test gitrepos with cabundle', { tags: '@upgrade' }, () => {
  it(
    qase(159, 'Fleet-159 Test cabundle secrets are not created without TLS certificate'),
    { tags: '@fleet-159', retries: 1 },
    () => {
      const repoName = 'default-159-test-cabundle-secrets-not-created';
      const path = 'qa-test-apps/nginx-app';
      const repoUrl = 'https://github.com/rancher/fleet-test-data/';
      cy.log('===========================');
      cy.log('Cluster Upgraded: ' + upgrade);
      cy.log('===========================');

      if (upgrade) {
        cy.checkGitRepoAfterUpgrade(repoName, 'fleet-local');
      } else {
        cy.continuousDeliveryMenuSelection();
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Active', '1/1');
      }
      cy.accesMenuSelection('local', 'Storage', 'Secrets');

      // Confirm cabundle secret is NOT created for the specified gitrepo
      cy.nameSpaceMenuToggle('All Namespaces');
      cy.filterInSearchBox(repoName + '-cabundle');
      cy.contains('There are no rows which match your search query.').should('be.visible');
    },
  );
});

describe('Test Crontab for Fleet job cleanup is present', { tags: '@upgrade' }, () => {
  it(qase(162, 'FLEET-162: Test Crontab for Fleet job cleanup is present'), { tags: '@fleet-162' }, () => {
    // This test doesnot require upgrade flag as it not creating anything,
    // only checking the existance of Crontab for Fleet cleanup job.

    cy.accesMenuSelection('local', 'Workloads', 'CronJobs');
    // The CronJob lives in the cattle-fleet-system (system) namespace
    cy.nameSpaceMenuToggle('All Namespaces');
    cy.filterInSearchBox('fleet-cleanup-gitrepo-jobs');

    // Check Crontab for Fleet Cleanup job present and is Active
    cy.verifyTableRow(0, 'Active', 'fleet-cleanup-gitrepo-jobs');

    // Check Crontab schedule is '@daily'
    cy.verifyTableRow(0, 'fleet-cleanup-gitrepo-jobs', '@daily');
  });
});

describe('Test "fleet-agent" image version on each downstream cluster', { tags: '@upgrade' }, () => {
  it(
    qase(163, 'FLEET-163: Test "fleet-agent" image version on each downstream cluster after upgrade '),
    { tags: '@fleet-163' },
    () => {
      const dsAllClusterList = ['imported-0', 'imported-1', 'imported-2'];
      cy.log('===========================');
      cy.log('Cluster Upgraded: ' + upgrade);
      cy.log('===========================');

      if (upgrade) {
        const fleetAppVersion = Cypress.expose('fleet_app_version');
        // Chart name format varies: fleet-105.0.3+up0.11.3 (old) or fleet-105.0.4_up0.12.0 (new)
        const match = fleetAppVersion.match(/[+_]up(.+)$/);
        expect(match, `fleet_app_version "${fleetAppVersion}" must contain +up or _up`).to.not.equal(null);
        const fleetAgentVersionBeforeUpgrade = match![1];
        cy.log('Fleet Agent image version BEFORE upgrade: ' + fleetAgentVersionBeforeUpgrade);

        dsAllClusterList.forEach((dsCluster) => {
          // Read the image from the Deployments list "Image" column: no pod detail page or slide-in panel needed.
          // fleet-agent is a Deployment from Fleet 0.12 (Rancher 2.11); older versions used a StatefulSet.
          cy.accesMenuSelection(dsCluster, 'Workloads', 'Deployments');
          cy.nameSpaceMenuToggle('All Namespaces');
          cy.filterInSearchBox('fleet-agent');
          cy.verifyTableRow(0, 'Active', 'fleet-agent');

          cy.contains('tr.main-row td', /fleet-agent:v\S+/, { timeout: 20000 })
            .invoke('text')
            .then((fleetAgentImageAfterUpgrade) => {
              const fleetAgentVersionAfterUpgrade = fleetAgentImageAfterUpgrade.trim().match(/fleet-agent:v(\S+)/)![1];
              cy.log(`${dsCluster} Fleet Agent image version AFTER upgrade: ${fleetAgentVersionAfterUpgrade}`);
              cy.wrap(fleetAgentVersionAfterUpgrade).should('not.eq', fleetAgentVersionBeforeUpgrade);
            });
        });
      } else {
        cy.log('This test has to run After Upgrade only');
      }
    },
  );
});

describe('Test Upgrade Kubernetes version of imported cluster support for fleet', { tags: '@k8supgrade' }, () => {
  it(
    qase(90, 'FLEET-90: Test Upgrade Kubernetes version of imported cluster support for fleet'),
    { tags: '@fleet-90' },
    () => {
      const dsAllClusterList = ['imported-0', 'imported-1', 'imported-2'];
      if (upgrade) {
        cy.log('K8s Version for all downstream cluster upgraded to given K8s version.');
      } else {
        // Upgrade K8s version of downstream cluster.
        dsAllClusterList.forEach((dsCluster) => {
          cy.k8sUpgradeInRancher(dsCluster);
        });
      }
    },
  );
});
