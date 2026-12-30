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

export const appName = 'nginx-keep';
export const branch = 'master';
export const path = 'qa-test-apps/nginx-app';
export const repoUrl = 'https://github.com/rancher/fleet-test-data/';
export const bannerMessageToAssert = /Matches 2 of 3 existing clusters, including "imported-\d"/;
export const key = 'key_env';
export const value = 'value_testing';
export const new_key = 'key_third_cluster';
export const new_value = 'value_third_cluster';
export const clusterGroupName = 'cluster-group-env-prod';
export const dsAllClusterList = ['imported-0', 'imported-1', 'imported-2'];
export const dsFirstClusterName = dsAllClusterList[0];
export const dsSecondClusterName = dsAllClusterList[1];
export const dsFirstTwoClusterList = dsAllClusterList.slice(0, 2);
export const dsThirdClusterName = dsAllClusterList[2];
export const NoAppBundleOrGitRepoPresentMessages = [
  'No repositories have been added',
  'No App Bundles have been created',
];
export const rancherVersion = Cypress.expose('rancher_version');
export const supported_versions_212_and_above = [
  /^(prime|prime-optimus|prime-optimus-alpha|prime-alpha|prime-rc|alpha)\/2\.(1[2-9]|[2-9]\d+)(\..*)?$/,
  /^head\/2\.(1[2-9])$/,
];
export const labelFirstTwoImportedClusters = `kubectl label -n fleet-default clusters.fleet.cattle.io \
  -l 'management.cattle.io/cluster-display-name in (${dsFirstTwoClusterList.join(',')})' ${key}=${value} {enter}`;
export const removeLabelFirstTwoImportedClusters = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name in (${dsFirstTwoClusterList.join(',')})' ${key}- {enter}`;
export const labelThirdImportedCluster = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name=${dsThirdClusterName}' ${key}=${value} {enter}`;
export const removeLabelThirdImportedCluster = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name=${dsThirdClusterName}' ${key}- {enter}`;
export const removeLabelSecondImportedCluster = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name=${dsSecondClusterName}' ${key}- {enter}`;

export const newLabelThirdImportedCluster = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name=${dsThirdClusterName}' ${new_key}=${new_value} {enter}`;
export const removeNewLabelThirdImportedCluster = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name=${dsThirdClusterName}' ${new_key}- {enter}`;
export const removeLabelFromAllClusters = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name in (${dsAllClusterList.join(',')})' ${key}- ${new_key}- {enter}`;
export const removeClusterGroupCommand = `kubectl delete clustergroups.fleet.cattle.io ${clusterGroupName} -n fleet-default {enter}`;

beforeEach(() => {
  cy.session('admin', () => {
    cy.login();
    cy.visit('/');
  });

  cy.visit('/');
  cy.deleteAllFleetRepos();
});

Cypress.config();
describe(
  'Test GitRepo Bundle name validation and max character trimming behavior in bundle',
  { tags: ['@p1_2', '@pr-tests'] },
  () => {
    it(
      qase(
        103,
        "Fleet-103: Test GitRepo bundle name TRIMMING behavior. GitRepo with '47 characters long is NOT TRIMMED but PATH is added with '-' to 53 characters'",
      ),
      { tags: '@fleet-103' },
      () => {
        const repoName = 'test-test-test-test-test-test-test-test-test-t';

        // Add Fleet repository and create it
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Active', repoName);

        // Navigate to Bundles
        cy.continuousDeliveryBundlesMenu();

        // Check bundle name trimed to less than 53 characters
        cy.contains('tr.main-row[data-testid="sortable-table-1-row"]').should('not.be.empty', { timeout: 25000 });
        cy.get(`table > tbody > tr.main-row[data-testid="sortable-table-1-row"]`)
          .children({ timeout: 300000 })
          .should('not.have.text', 'fleet-agent-local')
          .should('not.be.empty')
          .should('include.text', 'test-')
          .should(($ele) => {
            expect($ele).have.length.lessThan(53);
          });
        cy.checkApplicationStatus(appName);
      },
    );

    it(
      qase(
        104,
        "Fleet-104: Test GitRepo bundle name TRIMMING behavior. GitRepo with '59 characters long is TRIMMED to 53 characters max'",
      ),
      { tags: '@fleet-104' },
      () => {
        const repoName = 'test-test-test-test-test-test-test-test-test-test-test-test';

        // Add Fleet repository and create it
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Active', repoName);

        // Navigate to Bundles
        cy.continuousDeliveryBundlesMenu();

        // Check bundle name trimed to less than 53 characters
        cy.contains('tr.main-row[data-testid="sortable-table-1-row"]').should('not.be.empty', { timeout: 25000 });
        cy.get(`table > tbody > tr.main-row[data-testid="sortable-table-1-row"]`)
          .children({ timeout: 300000 })
          .should('not.have.text', 'fleet-agent-local')
          .should('not.be.empty')
          .should('include.text', 'test-')
          .should(($ele) => {
            expect($ele).have.length.lessThan(53);
          });
        cy.checkApplicationStatus(appName);
      },
    );

    it(
      qase(
        105,
        "Fleet-105: Test GitRepo NAME with 'INVALID and NORMAL characters' displays ERROR message and does NOT get created",
      ),
      { tags: '@fleet-105' },
      () => {
        const repoName = 'Test.1-repo-local-cluster';

        // For version 2.15 onwards, only add invalid name and check Next button is disabled
        if (!/\/2\.(1[0-4])/.test(rancherVersion)) {
          cy.continuousDeliveryMenuSelection();
          cy.clickCreateGitRepo();
          cy.typeValue('Name', repoName);
          cy.wait(500);
          cy.contains('button', 'Next').should('be.disabled');
          cy.clickButton('Cancel');
        } else {
          // For older versions (2.14 and below), allow Create but verify repo is not created
          cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
          cy.clickButton('Create');
          cy.clickButton('Cancel');
          cy.contains(new RegExp(NoAppBundleOrGitRepoPresentMessages.join('|'))).should('be.visible');
        }
      },
    );

    it(
      qase(
        106,
        "Fleet-106: Test GitRepo bundle name TRIMMING behavior. GitRepo with '54 characters long is TRIMMED to 53 characters max'",
      ),
      { tags: '@fleet-106' },
      () => {
        const repoName = 'test-test-test-test-123-456-789-0--test-test-test-test';

        // Add Fleet repository and create it
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Active', repoName);

        // Navigate to Bundles
        cy.continuousDeliveryBundlesMenu();

        // Check bundle name trimed to less than 53 characters
        cy.contains('tr.main-row[data-testid="sortable-table-1-row"]').should('not.be.empty', { timeout: 25000 });
        cy.get(`table > tbody > tr.main-row[data-testid="sortable-table-1-row"]`)
          .children({ timeout: 300000 })
          .should('not.have.text', 'fleet-agent-local')
          .should('not.be.empty')
          .should('include.text', 'test-')
          .should(($ele) => {
            expect($ele).have.length.lessThan(53);
          });
        cy.checkApplicationStatus(appName);
      },
    );

    it(
      qase(
        61,
        "Fleet-61: Test GitRepo NAME with 'INVALID and SPECIAL characters' displays ERROR message and does NOT get created",
      ),
      { tags: '@fleet-61' },
      () => {
        const repoName = 'Test.1-repo-local-cluster';

        // For version 2.15 onwards, only add invalid name and check Next button is disabled
        if (!/\/2\.(1[0-4])/.test(rancherVersion)) {
          cy.continuousDeliveryMenuSelection();
          cy.clickCreateGitRepo();
          cy.typeValue('Name', repoName);
          cy.wait(500);
          cy.contains('button', 'Next').should('be.disabled');
          cy.clickButton('Cancel');
        } else {
          // For older versions (2.14 and below), allow Create but verify repo is not created
          cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
          cy.clickButton('Create');
          cy.clickButton('Cancel');
          cy.contains(new RegExp(NoAppBundleOrGitRepoPresentMessages.join('|'))).should('be.visible');
        }
      },
    );
  },
);

describe('Test application deployment based on clusterGroup', { tags: ['@p1_2', '@pr-tests'] }, () => {
  let repoName;
  // Only used by Fleet-29.
  const newClusterGroupName = 'cluster-group-env-third-cluster';
  const removeNewClusterGroupCommand = `kubectl delete clustergroups.fleet.cattle.io ${newClusterGroupName} -n fleet-default --ignore-not-found {enter}`;

  beforeEach('Cleanup leftover cluster groups and labels etc. if any.', () => {
    cy.executeKubectlCommand(removeClusterGroupCommand);
    cy.executeKubectlCommand(removeNewClusterGroupCommand);
    cy.executeKubectlCommand(removeLabelFromAllClusters);
  });

  const clusterGroup: testData[] = [
    {
      qase_id: 25,
      test_explanation: "install single application to the all defined clusters in the 'clusterGroup'",
    },
    {
      qase_id: 27,
      test_explanation: "install existing application to the third cluster by adding it to the existing 'clusterGroup'",
    },
  ];

  clusterGroup.forEach(({ qase_id, test_explanation }) => {
    it(qase(qase_id, `Fleet-${qase_id}: Test ${test_explanation}`), { tags: `@fleet-${qase_id}` }, () => {
      repoName = `default-single-app-cluster-group-${qase_id}`;
      if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
        repoName = 'default-single-app-cluster-group';
      }

      // Assign label to the first 2 clusters i.e. imported-0 and imported-1 using kubectl command in terminal.
      cy.executeKubectlCommand(labelFirstTwoImportedClusters);

      // Create group of cluster consists of same label.
      cy.continuousDeliveryMenuSelection();
      cy.clickNavMenu(['Cluster Groups']);
      cy.contains('.title', 'Cluster Groups').should('be.visible');
      cy.createClusterGroup(clusterGroupName, key, value, bannerMessageToAssert);

      // Create a GitRepo targeting cluster group created.
      if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
        cy.clickNavMenu(['Resources']);
        cy.clickNavMenu(['Git Repos']);
        cy.wait(1000);
        cy.clickButton('Add Repository');
        cy.wait(1000);
        cy.clickButton('Edit as YAML');
        cy.addYamlFile('assets/cluster-group-tests/clusterGroup.yaml');
      } else {
        cy.clusterCountClusterGroup(clusterGroupName, 2);
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, deployToTarget: clusterGroupName });
      }
      cy.clickButton('Create');
      cy.checkGitRepoStatus(repoName, '1 / 1');

      // Check application status on both clusters i.e. imported-0 and imported-1
      dsFirstTwoClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces');
      });

      if (qase_id === 27) {
        cy.accesMenuSelection('Continuous Delivery', 'Clusters');
        cy.contains('.title', 'Clusters').should('be.visible');

        //Toggle Fleet namespace on cluster page to `fleet-default` if not being selected already.
        cy.fleetNamespaceToggle('fleet-default');

        // Add label to the third cluster i.e. imported-2
        cy.executeKubectlCommand(labelThirdImportedCluster);

        // Check existing clusterGroup for third cluster (imported-2) is added.
        if (!supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
          cy.clusterCountClusterGroup(clusterGroupName, 3);
        }

        // Check application is deployed on third cluster i.e. imported-2
        cy.checkApplicationStatus(appName, dsThirdClusterName, 'All Namespaces');

        // Remove label from the third cluster i.e. imported-2
        cy.wait(500);
        cy.accesMenuSelection('Continuous Delivery', 'Clusters');
        cy.executeKubectlCommand(removeLabelThirdImportedCluster);
      }
    });
  });

  it(
    qase(
      28,
      "Fleet-28: Test remove existing application from cluster-2 by removing it from an existing 'clusterGroup'",
    ),
    { tags: '@fleet-28' },
    () => {
      let repoName;
      repoName = 'default-single-app-cluster-group-28';
      if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
        repoName = 'default-single-app-cluster-group';
      }

      // Assign label to the first 2 clusters i.e. imported-0 and imported-1 using kubectl command in terminal.
      cy.executeKubectlCommand(labelFirstTwoImportedClusters);

      // Create group of cluster consists of same label.
      cy.continuousDeliveryMenuSelection();
      cy.clickNavMenu(['Cluster Groups']);
      cy.contains('.title', 'Cluster Groups').should('be.visible');
      cy.createClusterGroup(clusterGroupName, key, value, bannerMessageToAssert);

      // Create a GitRepo targeting cluster group created.
      if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
        cy.clickNavMenu(['Resources']);
        cy.clickNavMenu(['Git Repos']);
        cy.wait(1000);
        cy.clickButton('Add Repository');
        cy.wait(1000);
        cy.clickButton('Edit as YAML');
        cy.addYamlFile('assets/cluster-group-tests/clusterGroup.yaml');
      } else {
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, deployToTarget: clusterGroupName });
      }
      cy.clickButton('Create');
      cy.checkGitRepoStatus(repoName, '1 / 1');

      // Check first application status on both clusters.
      dsFirstTwoClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces');
      });

      // Check application is not installed on third cluster i.e. imported-2
      cy.checkApplicationStatus(appName, dsThirdClusterName, 'All Namespaces', false);

      cy.accesMenuSelection('Continuous Delivery', 'Clusters');
      cy.contains('.title', 'Clusters').should('be.visible');

      // Remove label from the Second cluster i.e. imported-1 using kubectl command in terminal.
      cy.executeKubectlCommand(removeLabelSecondImportedCluster);

      // Check application is absent i.e. removed from second cluster i.e. imported-1
      cy.checkApplicationStatus(appName, dsSecondClusterName, 'All Namespaces', false);
    },
  );

  it(
    qase(29, "Fleet-29: Test install app to new set of clusters from old set of clusters using 'clusterGroup'"),
    { tags: '@fleet-29' },
    () => {
      const repoName = 'default-single-app-cluster-group';

      // Assign label to the first 2 clusters i.e. imported-0 and imported-1 using kubectl command in terminal.
      cy.executeKubectlCommand(labelFirstTwoImportedClusters);

      // Create group of cluster consists of same label.
      cy.continuousDeliveryMenuSelection();
      cy.clickNavMenu(['Cluster Groups']);
      cy.contains('.title', 'Cluster Groups').should('be.visible');
      cy.createClusterGroup(clusterGroupName, key, value, bannerMessageToAssert);

      // Create a GitRepo targeting cluster group created.
      cy.clickNavMenu(['Resources']);
      cy.clickNavMenu(['Git Repos']);
      cy.wait(1000);
      cy.clickButton('Add Repository');
      cy.wait(1000);
      cy.clickButton('Edit as YAML');
      cy.addYamlFile('assets/cluster-group-tests/clusterGroup.yaml');
      cy.clickButton('Create');
      cy.checkGitRepoStatus(repoName, '1 / 1');

      // Check first application status on both clusters i.e. imported-0 and imported-1
      dsFirstTwoClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces');
      });

      cy.executeKubectlCommand(newLabelThirdImportedCluster);

      // Create another clusterGroup using third cluster.
      const newBannerMessageToAssert = /Matches 1 of 3 existing clusters: "imported-\d"/;
      cy.continuousDeliveryMenuSelection();
      cy.clickNavMenu(['Cluster Groups']);
      cy.contains('.title', 'Cluster Groups').should('be.visible');
      cy.createClusterGroup(newClusterGroupName, new_key, new_value, newBannerMessageToAssert);

      // Update GitRepo with newly created clusterGroup.
      cy.continuousDeliveryMenuSelection();
      cy.fleetNamespaceToggle('fleet-default');
      cy.verifyTableRow(0, 'Active', repoName);
      cy.open3dotsMenu(repoName, 'Edit Config');
      cy.clickButton('Edit as YAML');
      cy.getYamlEditorValue().then((yamlText) => {
        expect(yamlText).to.include(clusterGroupName, `GitRepo YAML should reference ${clusterGroupName}`);
        cy.setYamlEditorValue(yamlText.replace(clusterGroupName, newClusterGroupName));
      });
      cy.clickButton('Save');
      cy.checkGitRepoStatus(repoName, '1 / 1');

      // Check application is present on third cluster i.e. imported-2
      cy.checkApplicationStatus(appName, dsThirdClusterName, 'All Namespaces');

      // Check application status on first 2 clusters i.e. imported-0 and imported-1
      // Application should be removed from first 2 clusters i.e. imported-0 and imported-1
      dsFirstTwoClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces', false);
      });
    },
  );
});

describe('Test multiple applications deployment based on clusterGroup', { tags: ['@p1_2', '@pr-tests'] }, () => {
  beforeEach('Cleanup leftover clusterGroups or labels if any.', () => {
    cy.executeKubectlCommand(removeClusterGroupCommand);
    cy.executeKubectlCommand(removeLabelFromAllClusters);
  });

  it(
    qase(26, "Fleet-26: Test install multiple applications to the all defined clusters in the 'clusterGroup'"),
    { tags: '@fleet-26' },
    () => {
      const repoName = 'default-single-app-cluster-group-26';
      const path2 = 'multiple-paths/config';

      // Assign label to the first 2 clusters i.e. imported-0 and imported-1 using kubectl command in terminal.
      cy.executeKubectlCommand(labelFirstTwoImportedClusters);

      // Create group of cluster consists of same label.
      cy.continuousDeliveryMenuSelection();
      cy.clickNavMenu(['Cluster Groups']);
      cy.contains('.title', 'Cluster Groups').should('be.visible');
      cy.fleetNamespaceToggle('fleet-default');
      cy.createClusterGroup(clusterGroupName, key, value, bannerMessageToAssert);

      // Create a GitRepo targeting cluster group created.
      if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
        cy.clickNavMenu(['Resources']);
        cy.clickNavMenu(['Git Repos']);
        cy.wait(1000);
        cy.clickButton('Add Repository');
        cy.wait(1000);
        cy.clickButton('Edit as YAML');
        cy.addYamlFile('assets/cluster-group-tests/clusterGroupMultipleApps.yaml');
      } else {
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, path2, deployToTarget: clusterGroupName });
      }
      cy.clickButton('Create');
      cy.checkGitRepoStatus(repoName, '2 / 2');

      // Check first application status on both clusters i.e. imported-0 and imported-1
      dsFirstTwoClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces');
      });

      dsFirstTwoClusterList.forEach((dsCluster) => {
        // Check second application status on both clusters i.e. imported-0 and imported-1
        // Adding wait to load page correctly to avoid interference with hamburger-menu.
        cy.wait(500);
        cy.accesMenuSelection(dsCluster, 'Storage', 'ConfigMaps');
        cy.nameSpaceMenuToggle('test-fleet-mp-config');
        cy.filterInSearchBox('mp-app-config');
        cy.get('td.col-link-detail > span').contains('mp-app-config').click();
      });
    },
  );
});

describe("Test Application deployment based on 'clusterSelector'", { tags: '@p1_2' }, () => {
  let gitRepoFile;

  beforeEach('Remove labels from all clusters.', () => {
    cy.executeKubectlCommand(removeLabelFromAllClusters);
  });

  const clusterSelector: testData[] = [
    {
      qase_id: 9,
      app: 'single-app',
      test_explanation: 'single-app to the 2 clusters',
      bundle_count: '1 / 1',
    },
    {
      qase_id: 18,
      app: 'multiple-apps',
      test_explanation: 'multiple-apps to the 2 clusters',
      bundle_count: '2 / 2',
    },
    {
      qase_id: 20,
      app: 'single-app',
      test_explanation: 'install existing application to the third cluster by adding it to the existing',
      bundle_count: '1 / 1',
    },
  ];

  clusterSelector.forEach(({ qase_id, app, test_explanation, bundle_count }) => {
    it(
      qase(qase_id, `Fleet-${qase_id}: Test install ${test_explanation} using clusterSelector(matchLabels) in GitRepo`),
      { tags: `@fleet-${qase_id}` },
      () => {
        // Assign label to the first 2 clusters i.e. imported-0 and imported-1 using kubectl command in terminal.
        cy.accesMenuSelection('local');
        cy.executeKubectlCommand(labelFirstTwoImportedClusters);

        cy.continuousDeliveryMenuSelection();
        cy.clickNavMenu(['Clusters']);
        cy.contains('.title', 'Clusters').should('be.visible');
        cy.fleetNamespaceToggle('fleet-default');

        // Get GitRepo YAML file according to test.
        if (qase_id === 9 || qase_id === 20) {
          gitRepoFile = 'assets/git-repo-single-app-cluster-selector.yaml';
        } else if (qase_id === 18) {
          gitRepoFile = 'assets/git-repo-multiple-app-cluster-selector.yaml';
        } else {
          throw Error('There is not GitRepo file present for given test case.');
        }

        // Create a GitRepo targeting cluster group created from YAML.
        if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
          cy.clickNavMenu(['Resources']);
        }
        cy.clickNavMenu(['Git Repos']);
        cy.wait(1000);

        cy.clickButton('Add Repository');
        // Cypress too fast to click on button.
        cy.wait(1000);
        cy.clickButton('Edit as YAML');
        cy.addYamlFile(gitRepoFile);
        cy.clickButton('Create');
        cy.checkGitRepoStatus(`default-${app}-cluster-selector`, `${bundle_count}`);

        // Check application status on both clusters.
        dsFirstTwoClusterList.forEach((dsCluster) => {
          cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces');
        });

        // Add same label on third cluster
        if (qase_id === 20) {
          // Add label to the third cluster
          cy.executeKubectlCommand(labelThirdImportedCluster);

          // Check application deployed to third cluster
          cy.wait(500);
          cy.checkApplicationStatus(appName, dsThirdClusterName, 'All Namespaces');

          // Remove label from the third cluster i.e. imported-2 using kubectl command in terminal.
          cy.executeKubectlCommand(removeLabelThirdImportedCluster);
        }

        // Check another application on each cluster.
        // This check is valid for deploy muilple application
        // on cluster selector test only.
        if (qase_id === 18) {
          dsFirstTwoClusterList.forEach((dsCluster) => {
            // Check second application status on both clusters.
            // Adding wait to load page correctly to avoid interference with hamburger-menu.
            cy.wait(500);
            cy.accesMenuSelection(dsCluster, 'Storage', 'ConfigMaps');
            cy.nameSpaceMenuToggle('test-fleet-mp-config');
            cy.filterInSearchBox('mp-app-config');
            cy.get('td.col-link-detail > span').contains('mp-app-config').click();
          });
        }
      },
    );
  });

  it(
    qase(
      19,
      'Fleet-19: Test remove label from cluster-2 to remove application from it when application deployed using clusterSelector(matchLabels)',
    ),
    { tags: '@fleet-19' },
    () => {
      gitRepoFile = 'assets/git-repo-multiple-app-cluster-selector.yaml';

      // Assign label to the clusters using kubectl command in terminal.
      cy.executeKubectlCommand(labelFirstTwoImportedClusters);

      cy.accesMenuSelection('Continuous Delivery', 'Clusters');
      cy.contains('.title', 'Clusters').should('be.visible');
      cy.fleetNamespaceToggle('fleet-default');

      // Create a GitRepo targeting cluster group created from YAML.
      if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
        cy.clickNavMenu(['Resources']);
      }
      cy.clickNavMenu(['Git Repos']);
      cy.wait(1000);
      cy.clickButton('Add Repository');
      cy.wait(1000);
      cy.clickButton('Edit as YAML');
      cy.addYamlFile(gitRepoFile);
      cy.clickButton('Create');
      cy.checkGitRepoStatus('default-multiple-apps-cluster-selector', '2 / 2');

      // Check first application status on both clusters.
      dsFirstTwoClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces');
      });

      // Remove label from the Second cluster i.e. imported-1
      cy.wait(500);
      cy.accesMenuSelection('Continuous Delivery', 'Clusters');

      //Toggle Fleet namespace on cluster page to `fleet-default` if not being selected already.
      cy.fleetNamespaceToggle('fleet-default');

      cy.executeKubectlCommand(removeLabelSecondImportedCluster);

      // Check application is absent i.e. removed from second cluster i.e. imported-1
      cy.checkApplicationStatus(appName, dsSecondClusterName, 'All Namespaces', false);

      // Check application is available on first cluster i.e. imported-0
      cy.checkApplicationStatus(appName, dsFirstClusterName, 'All Namespaces');
    },
  );
  it(
    qase(22, 'Fleet-22: Test install app to new set of clusters from old set of clusters'),
    { tags: '@fleet-22' },
    () => {
      if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
        console.log({
          message: 'UI for `clusterGroup` option is removed and available only via YAML. So Skipping tests.',
        });
      } else {
        const repoName = 'default-multiple-apps-cluster-selector';

        gitRepoFile = 'assets/git-repo-multiple-app-cluster-selector.yaml';

        // Assign label to the clusters i.e. imported-0 and imported-1 using kubectl command in terminal.
        cy.executeKubectlCommand(labelFirstTwoImportedClusters);

        cy.accesMenuSelection('Continuous Delivery', 'Clusters');
        cy.contains('.title', 'Clusters').should('be.visible');
        cy.fleetNamespaceToggle('fleet-default');

        // Create a GitRepo targeting cluster selector created from YAML.
        if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
          cy.clickNavMenu(['Resources']);
        }
        cy.clickNavMenu(['Git Repos']);
        cy.wait(1000);
        cy.clickButton('Add Repository');
        cy.wait(1000);
        cy.clickButton('Edit as YAML');
        cy.addYamlFile(gitRepoFile);
        cy.clickButton('Create');
        cy.checkGitRepoStatus('default-multiple-apps-cluster-selector', '2 / 2');

        // Check first application status on both clusters.
        dsFirstTwoClusterList.forEach((dsCluster) => {
          cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces');
        });

        // Add label to the third cluster
        cy.accesMenuSelection('Continuous Delivery', 'Clusters');
        cy.contains('.title', 'Clusters').should('be.visible');
        cy.executeKubectlCommand(labelThirdImportedCluster);

        // Update GitRepo with newly created clusterGroup.
        cy.addFleetGitRepo({ repoName, deployToTarget: 'Advanced', fleetNamespace: 'fleet-default', editConfig: true });
        cy.clickButton('Save');
        cy.checkGitRepoStatus(repoName, '2 / 2');

        // Check application is present on third cluster i.e. imported-2
        cy.checkApplicationStatus(appName, dsThirdClusterName, 'All Namespaces');

        // Check application status on first 2 clusters i.e. imported-0 and imported-1
        // Application should be removed from first 2 clusters i.e. imported-0 and imported-1
        dsFirstTwoClusterList.forEach((dsCluster) => {
          cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces', false);
        });
      }
    },
  );
});

describe("Test Application deployment based on 'clusterGroupSelector'", { tags: '@p1_2' }, () => {
  const clusterGroupLabelKey = 'cluster_group_selector_env';
  const clusterGroupLabelValue = 'cluster_group_selector_test';
  let clusterGroupSelectorFile;

  beforeEach('Cleanup leftover cluster groups and labels if any.', () => {
    cy.executeKubectlCommand(removeClusterGroupCommand);
    cy.executeKubectlCommand(removeLabelFromAllClusters);
  });

  const clusterSelector: testData[] = [
    {
      qase_id: 30,
      app: 'single-app',
      test_explanation: 'single-app to the multiple',
      bundle_count: '1 / 1',
    },
    {
      qase_id: 31,
      app: 'multi-apps',
      test_explanation: 'multiple-apps to the multiple',
      bundle_count: '2 / 2',
    },
    {
      qase_id: 32,
      app: 'single-app',
      test_explanation: 'install existing application to the third cluster by adding it to the existing',
      bundle_count: '1 / 1',
    },
  ];

  clusterSelector.forEach(({ qase_id, app, test_explanation, bundle_count }) => {
    it(
      qase(qase_id, `Fleet-${qase_id}: Test install ${test_explanation}  cluster using "clusterGroupSelector"`),
      { tags: `@fleet-${qase_id}` },
      () => {
        // Assign label to the first 2 clusters i.e. imported-0 and imported-1
        cy.executeKubectlCommand(labelFirstTwoImportedClusters);

        cy.accesMenuSelection('Continuous Delivery', 'Clusters');
        cy.contains('.title', 'Clusters').should('be.visible');

        // Create group of cluster consists of same label.
        cy.clickNavMenu(['Cluster Groups']);
        cy.contains('.title', 'Cluster Groups').should('be.visible');
        cy.createClusterGroup(
          clusterGroupName,
          key,
          value,
          bannerMessageToAssert,
          true,
          clusterGroupLabelKey,
          clusterGroupLabelValue,
        );

        // Get GitRepo YAML file according to test.
        if (qase_id === 30 || qase_id === 32) {
          clusterGroupSelectorFile = 'assets/gitrepo-single-app-cluster-group-selector.yaml';
        } else if (qase_id === 31) {
          clusterGroupSelectorFile = 'assets/gitrepo-multi-app-cluster-group-selector.yaml';
        } else {
          throw Error('There is not GitRepo file present for given test case.');
        }

        // Create a GitRepo targeting cluster group created from YAML.
        if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
          cy.clickNavMenu(['Resources']);
        }
        cy.clickNavMenu(['Git Repos']);
        cy.wait(1000);

        cy.clickButton('Add Repository');
        cy.wait(1000);
        cy.clickButton('Edit as YAML');
        cy.addYamlFile(clusterGroupSelectorFile);
        cy.clickButton('Create');
        cy.checkGitRepoStatus(`default-${app}-cluster-group-selector`, `${bundle_count}`);

        // Check application status on both clusters.
        dsFirstTwoClusterList.forEach((dsCluster) => {
          cy.checkApplicationStatus(appName, dsCluster, 'All Namespaces');
        });

        // Ensure application is not present on third cluster i.e. imported-2
        // by passing 'present: false' to 'checkApplicationStatus'
        cy.checkApplicationStatus(appName, dsThirdClusterName, 'All Namespaces', false);

        // Add same label on third cluster i.e. imported-2
        if (qase_id === 32) {
          cy.accesMenuSelection('Continuous Delivery', 'Clusters');
          cy.contains('.title', 'Clusters').should('be.visible');

          // Add label to the third cluster i.e. imported-2 using kubectl command in terminal.
          cy.executeKubectlCommand(labelThirdImportedCluster);

          // Check application deployed to third cluster(imported-2)
          // Along with other 2 clusters (imported-0 and imported-1).
          cy.wait(500);
          cy.checkApplicationStatus(appName, dsThirdClusterName, 'All Namespaces');

          cy.executeKubectlCommand(removeLabelThirdImportedCluster);
        }

        // Check another application on each cluster.
        // This check is valid for deploy muilple application
        // on cluster selector test only.
        if (qase_id === 31) {
          dsFirstTwoClusterList.forEach((dsCluster) => {
            // Check second application status on both clusters.
            // Adding wait to load page correctly to avoid interference with hamburger-menu.
            cy.wait(500);
            cy.accesMenuSelection(dsCluster, 'Storage', 'ConfigMaps');
            cy.nameSpaceMenuToggle('test-fleet-mp-config');
            cy.filterInSearchBox('mp-app-config');
            cy.get('td.col-link-detail > span').contains('mp-app-config').click();
          });
        }
      },
    );
  });
});

describe('Test namespace deletion when bundle is deleted', { tags: ['@p1_2', '@pr-tests'] }, () => {
  it(qase(131, 'Fleet-131: Test NAMESPACE will be DELETED after GitRepo is deleted.'), { tags: '@fleet-131' }, () => {
    const repoName = 'test-ns-deleted-when-bundle-deleted';
    const namespaceName = 'my-custom-namespace';

    cy.fleetNamespaceToggle('fleet-local');
    cy.clickCreateGitRepo();
    cy.clickButton('Edit as YAML');
    cy.addYamlFile('assets/131-ns-deleted-when-bundle-deleted.yaml');
    cy.clickButton('Create');
    cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

    // Check namespace is created
    cy.accesMenuSelection('local', 'Projects/Namespaces');
    cy.filterInSearchBox(namespaceName);
    cy.verifyTableRow(0, 'Active', namespaceName);

    // Delete GitRepo
    cy.deleteAllFleetRepos();

    // Check namespace is deleted
    cy.accesMenuSelection('local', 'Projects/Namespaces');
    cy.filterInSearchBox(namespaceName);
    // Scoped to rows: 2.16's query box shows the filter text itself.
    cy.contains('tr.main-row', namespaceName, { timeout: 40000 }).should('not.exist');
  });

  it(
    qase(164, 'Fleet-164: Test NAMESPACE will be DELETED after main NESTED GitRepo is deleted.'),
    { tags: '@fleet-164' },
    () => {
      const repoName = 'test-ns-deleted-with-nested-bundle';
      const repoName2 = 'my-gitrepo';
      const namespaceName = 'my-custom-namespace';
      const repoUrl = 'https://github.com/fleetqa/fleet-qa-examples-public';
      const branch = 'main';
      const path = 'bundles-delete-namespaces-nested';

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
      cy.clickButton('Create');
      // As 2 gitrepos are created, we need to wait for both to be displayed
      // before we can check the status
      cy.wait(2000);
      cy.verifyTableRow(1, 'Active', repoName);
      cy.verifyTableRow(0, 'Active', repoName2);

      // Check namespace is created
      cy.accesMenuSelection('local', 'Projects/Namespaces');
      cy.filterInSearchBox(namespaceName);
      cy.verifyTableRow(0, 'Active', namespaceName);

      // Go back to the GitRepos and delete only the main one
      cy.continuousDeliveryMenuSelection();
      cy.fleetNamespaceToggle('fleet-local');
      cy.filterInSearchBox(repoName); // this is the main one

      // Since whe expeect that the deletion of the main one also
      // deletes the nested one, the 'deleteAll' function will check this
      cy.deleteAll();

      // Check namespace is deleted
      cy.accesMenuSelection('local', 'Projects/Namespaces');
      cy.filterInSearchBox(namespaceName);
      // Scoped to rows: 2.16's query box shows the filter text itself.
      cy.contains('tr.main-row', namespaceName, { timeout: 50000 }).should('not.exist');
    },
  );
});

describe('Test Fleet Resource Count', { tags: '@p1_2' }, () => {
  it(qase(155, 'Fleet-155: Test clusters resource count is correct'), { tags: '@fleet-155' }, () => {
    const repoName = 'default-cluster-count-155';
    const branch = 'master';
    const path = 'simple';
    const repoUrl = 'https://github.com/rancher/fleet-examples';
    const multipliedResourceCount = true;

    // Get Default Resources from single cluster before GitRepo.
    cy.currentClusterResourceCount(dsFirstClusterName);

    cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
    cy.clickButton('Create');
    cy.checkGitRepoStatus(repoName, '1 / 1', '18 / 18', { timeout: 50000 });

    // Get the Resource count from GitRepo and store it.
    cy.gitRepoResourceCountAsInteger(repoName, 'fleet-default');

    // Get Actual Resources from single cluster by subtracting default resources.
    cy.actualResourceOnCluster(dsFirstClusterName);

    // Compare Resource count from GitRepo with Cluster resource.
    cy.compareClusterResourceCount(multipliedResourceCount);
  });
});

if (!/\/2\.11/.test(Cypress.expose('rancher_version'))) {
  describe('Test HelmOps', { tags: ['@p1_2'] }, () => {
    it(qase(165, 'FLEET-165: Test basic HelmOps creation'), { tags: '@fleet-165' }, () => {
      cy.addHelmOp({
        fleetNamespace: 'fleet-local',
        repoName: 'helmapp-grafana',
        repoUrl: 'https://grafana.github.io/helm-charts',
        chart: 'grafana',
      });

      cy.verifyTableRow(0, 'Active', '1/1');
    });

    it(qase(197, 'FLEET-197: Test Helmops creation with a fixed version'), { tags: '@fleet-197' }, () => {
      cy.addHelmOp({
        fleetNamespace: 'fleet-default',
        repoName: 'helmapp-grafana-fixed-version',
        repoUrl: 'https://grafana.github.io/helm-charts',
        chart: 'grafana',
        version: '10.1.0',
        deployTo: 'All Clusters',
      });

      cy.verifyTableRow(0, 'Active', '10.1.0');
    });

    it(qase(198, 'FLEET-198: Test incorrect chart version cannot be installed'), { tags: '@fleet-198' }, () => {
      cy.addHelmOp({
        fleetNamespace: 'fleet-local',
        repoName: 'helmapp-grafana-bad-version',
        repoUrl: 'https://grafana.github.io/helm-charts',
        chart: 'grafana',
        version: '999999999',
      });

      cy.verifyTableRow(0, 'Error', '0/0');
      cy.contains('Could not get a chart version: no chart version found for grafana-999999999').should('be.visible');
    });

    it(qase(190, 'FLEET-190: Test Faulty Helm Ops display short error message'), { tags: '@fleet-190' }, () => {
      cy.addHelmOp({
        fleetNamespace: 'fleet-local',
        repoName: 'faulty-helm-ops',
        repoUrl: 'https://github.com/rancher',
        chart: 'fleet-examples/tree/master/single-cluster/helm',
      });

      cy.contains(
        'Could not get a chart version: failed to read helm repo from https://github.com/rancher/index.yaml, error code: 404',
      ).should('be.visible');
      cy.contains('DOCTYPE html').should('not.exist');
    });

    // Temporary test to demonstrate QASE case creation for new automation; remove once the QASE update is done.
    it(qase(0, 'Fleet-XXX: Test Helm Ops list page is accessible'), { tags: '@fleet-XXX' }, () => {
      cy.accesMenuSelection('Continuous Delivery', 'Resources', 'Helm Ops');
      cy.get('.primaryheader > h1').should('contain', 'Helm Ops');
    });
  });
}

describe('Test Helm app with Custom Values', { tags: '@p1_2' }, () => {
  const configMapName = 'test-map';
  const repoTestData: testData[] = [
    { qase_id: 173, message: '`valuesFrom` with empty', path: 'qa-test-apps/helm-app/values-from-with-empty-values' },
    { qase_id: 174, message: '`valuesFrom` with NO', path: 'qa-test-apps/helm-app/values-from-with-no-values' },
    { qase_id: 175, message: '`valuesFiles` with empty', path: 'qa-test-apps/helm-app/values-files-with-empty-values' },
    { qase_id: 176, message: '`valuesFiles` with NO', path: 'qa-test-apps/helm-app/values-files-with-no-values' },
  ];

  beforeEach('Cleanup leftover ConfigMap if any.', () => {
    cy.deleteConfigMap(configMapName);
  });

  repoTestData.forEach(({ qase_id, message, path }) => {
    it(
      qase(qase_id, `FLEET-${qase_id}: Test helm-app using "${message}" values in the fleet.yaml file.`),
      { tags: `@fleet-${qase_id}` },
      () => {
        const repoName = `local-cluster-fleet-${qase_id}`;

        // Create ConfigMap before create GitRepo
        if (qase_id === 173 || qase_id === 174) {
          cy.createConfigMap(configMapName);
        }

        // Create GitRepo
        cy.continuousDeliveryMenuSelection();
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Active', repoName);
        cy.wait(1000);
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');
      },
    );
  });
});

describe('Create specified bundles from GitRepo', { tags: '@p1_2' }, () => {
  if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
    it(
      qase(180, 'FLEET-180: Test GitRepo creates bundles specified under bundles: without option: field'),
      { tags: '@fleet-180' },
      () => {
        const repoName = 'test-bundle';
        const gitrepo_file = 'assets/gitrepo-bundle-create-tests/180-gitrepo-create-bundle.yaml';
        const bundle_count = '3 / 3';
        const resource_count = '12 / 12';

        // Create GitRepo
        cy.continuousDeliveryMenuSelection();
        cy.clickCreateGitRepo();
        cy.clickButton('Edit as YAML');
        cy.wait(1000);
        cy.addYamlFile(gitrepo_file);
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, bundle_count, resource_count);
        cy.continuousDeliveryBundlesMenu();

        // Verify all expected bundles
        cy.filterInSearchBox('test-bundle-driven-helm');
        cy.verifyTableRow(0, 'Active', 'test-bundle-driven-helm');
        cy.filterInSearchBox('test-bundle-driven-kustomize');
        cy.verifyTableRow(0, 'Active', 'test-bundle-driven-kustomize');
        cy.filterInSearchBox('test-bundle-driven-simple');
        cy.verifyTableRow(0, 'Active', 'test-bundle-driven-simple');
      },
    );

    it(
      qase(181, 'FLEET-181: Test GitRepo creates bundles specified under bundles: with option: field'),
      { tags: '@fleet-181' },
      () => {
        const repoName = 'test-bundle-dev-prod';
        const gitrepo_file = 'assets/gitrepo-bundle-create-tests/181-gitrepo-create-dev-prod-bundle.yaml';
        const bundle_count = '4 / 4';
        const resource_count = '15 / 15';

        // Create GitRepo
        cy.continuousDeliveryMenuSelection();
        cy.clickCreateGitRepo();
        cy.clickButton('Edit as YAML');
        cy.wait(1000);
        cy.addYamlFile(gitrepo_file);
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, bundle_count, resource_count);
        cy.continuousDeliveryBundlesMenu();

        // Verify all expected bundles
        cy.filterInSearchBox('test-bundle-dev-prod-driven-helm');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-prod-driven-helm');
        cy.filterInSearchBox('test-bundle-dev-prod-driven-kustomize-dev');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-prod-driven-kustomize-dev');
        cy.filterInSearchBox('test-bundle-dev-prod-driven-kustomize-prod');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-prod-driven-kustomize-prod');
        cy.filterInSearchBox('test-bundle-dev-prod-driven-simple');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-prod-driven-simple');
      },
    );

    it(
      qase(
        182,
        'FLEET-182: Test update GitRepo by removing prod.yaml from option and verify that prod bundle should not be created.',
      ),
      { tags: '@fleet-182' },
      () => {
        const repoName = 'test-bundle-dev';
        const gitrepo_file = 'assets/gitrepo-bundle-create-tests/182-gitrepo-create-dev-bundle.yaml';
        const bundle_count = '3 / 3';
        const resource_count = '12 / 12';

        // Create GitRepo
        cy.continuousDeliveryMenuSelection();
        cy.clickCreateGitRepo();
        cy.clickButton('Edit as YAML');
        cy.wait(1000);
        cy.addYamlFile(gitrepo_file);
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, bundle_count, resource_count);
        cy.continuousDeliveryBundlesMenu();

        // Verify all expected bundles
        cy.filterInSearchBox('test-bundle-dev-driven-helm');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-driven-helm');
        cy.filterInSearchBox('test-bundle-dev-driven-kustomize-dev');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-driven-kustomize-dev');
        cy.filterInSearchBox('test-bundle-dev-driven-simple');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-driven-simple');
      },
    );

    it(
      qase(
        183,
        'FLEET-183: Test update GitRepo by adding test.yaml under option and verify that prod bundle should not be created.',
      ),
      { tags: '@fleet-183' },
      () => {
        const repoName = 'test-bundle-dev-test';
        const gitrepo_file = 'assets/gitrepo-bundle-create-tests/183-gitrepo-create-dev-test-bundle.yaml';
        const bundle_count = '4 / 4';
        const resource_count = '15 / 15';

        // Create GitRepo
        cy.continuousDeliveryMenuSelection();
        cy.clickCreateGitRepo();
        cy.clickButton('Edit as YAML');
        cy.wait(1000);
        cy.addYamlFile(gitrepo_file);
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, bundle_count, resource_count);
        cy.continuousDeliveryBundlesMenu();

        // Verify all expected bundles
        cy.filterInSearchBox('test-bundle-dev-test-driven-helm');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-test-driven-helm');
        cy.filterInSearchBox('test-bundle-dev-test-driven-kustomize-dev');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-test-driven-kustomize-dev');
        cy.filterInSearchBox('test-bundle-dev-test-driven-kustomize-test');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-test-driven-kustomize-test');
        cy.filterInSearchBox('test-bundle-dev-test-driven-simple');
        cy.verifyTableRow(0, 'Active', 'test-bundle-dev-test-driven-simple');
      },
    );
  }
});

// Skipping test due to known issue with longhorn-crd bundle status.
// Issue link: https://github.com/rancher/fleet/issues/6228
describe('Test Fleet bundle status for longhorn-crd', { tags: '@p1_2' }, () => {
  it.skip(
    qase(
      139,
      "Fleet-139: Test CRD's for longhorn application should be in active state not in modified state when correctDrift enabled",
    ),
    { tags: '@fleet-139' },
    () => {
      const repoName = 'default-longhorn-crd-bundle-status';
      const path = 'qa-test-apps/longhorn-crd';

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path, correctDrift: 'yes' });
      cy.clickButton('Create');
      cy.checkGitRepoStatus(repoName, '1 / 1', '81 / 81');

      // Check bundle status of longhorn-crd
      cy.continuousDeliveryBundlesMenu();
      cy.filterInSearchBox(repoName);
      cy.verifyTableRow(0, 'Active', repoName);
    },
  );
});

describe('Test non-yaml file into bundle.', { tags: '@p1_2' }, () => {
  it(
    qase(87, 'Fleet-87: Test .fleetignore ignores content of non-yaml file into bundle.'),
    { tags: '@fleet-87' },
    () => {
      const repoName = 'test-resource-ignore';
      const path = 'qa-test-apps/fleet-ignore-test';

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
      cy.clickButton('Create');

      cy.checkGitRepoStatus(repoName, '1 / 1', '3 / 3');

      dsAllClusterList.forEach((dsCluster) => {
        // Verify only nginx application created on each cluster.
        cy.checkApplicationStatus('nginx-not-to-be-ignore', dsCluster, 'All Namespaces');

        // Verify that No ConfigMaps is created which is present on the path.
        cy.checkApplicationStatus(
          'test-config-map-ignored',
          dsCluster,
          'All Namespaces',
          false,
          'Storage',
          'ConfigMaps',
        );
        cy.checkApplicationStatus('config-map-ignored', dsCluster, 'All Namespaces', false, 'Storage', 'ConfigMaps');
      });
    },
  );
});

describe('Test GitRepoRestrictions scenarios for GitRepo application deployment.', { tags: '@p1_2' }, () => {
  const branch = 'master';
  const path = 'qa-test-apps/nginx-app';
  const repoUrl = 'https://github.com/rancher/fleet-test-data/';
  const appName = 'nginx-keep';
  const allowedTargetNamespace = 'allowed-namespace';

  it(
    qase(39, 'Fleet-39: Test "GitRepoRestrictions" on non-existent namespace throws error in the UI'),
    { tags: '@fleet-39' },
    () => {
      cy.continuousDeliveryMenuSelection();
      cy.continuousDeliveryGitRepoRestrictionsMenu();
      cy.clickButton('Create from YAML');
      cy.addYamlFile('assets/git-repo-restrictions-non-exists-ns.yaml');
      cy.clickButton('Create');
      cy.get('[data-testid="banner-content"] > span').contains('namespaces "iamnotexists" not found');
      cy.clickButton('Cancel');
    },
  );

  it(
    qase(
      40,
      'Fleet-40: Test "GitRepoRestrictions" override "defaultNamespace" in fleet.yaml of application over "allowedTargetNamespace"',
    ),
    { tags: '@fleet-40' },
    () => {
      const repoName = 'local-gitreporestrictions-fleet-40';

      // Create GitRepoRestrictions with allowedTargetNamespace
      cy.continuousDeliveryMenuSelection();
      cy.continuousDeliveryGitRepoRestrictionsMenu();
      cy.clickButton('Create from YAML');

      cy.addYamlFile('assets/git-repo-restrictions-allowed-target-ns.yaml');
      cy.clickButton('Create');

      // Add Fleet repository and create it
      cy.wait(200);
      cy.addFleetGitRepo({ repoName, repoUrl, branch, path, allowedTargetNamespace, local: true });

      cy.clickButton('Create');
      cy.verifyTableRow(0, 'Active', repoName);
      cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

      // Verify application is created in allowed namespace.
      cy.accesMenuSelection('local', 'Workloads', 'Pods');
      cy.nameSpaceMenuToggle(allowedTargetNamespace);
      cy.filterInSearchBox(appName);
      cy.get('.col-link-detail').contains(appName).should('be.visible');

      cy.deleteAllGitRepoRestrictions();
    },
  );

  it(
    qase(
      41,
      'Fleet-41: Test "allowedTargetNamespace" from "GitRepoRestrictions" overrides "defaultNamespace" in fleet.yaml of application on existing GitRepo',
    ),
    { tags: '@fleet-41' },
    () => {
      const repoName = 'local-gitreporestrictions-fleet-41';

      // Create GitRepoRestrictions with allowedTargetNamespace
      cy.continuousDeliveryMenuSelection();
      cy.continuousDeliveryGitRepoRestrictionsMenu();
      cy.clickButton('Create from YAML');
      cy.addYamlFile('assets/git-repo-restrictions-allowed-target-ns.yaml');
      cy.clickButton('Create');

      // Add Fleet repository and create it
      cy.wait(200);
      cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
      cy.clickButton('Create');
      // State shows 'Git Updating' (not 'Error') on restriction violation, so assert the message only.
      cy.verifyTableRow(0, repoName);
      cy.get('td.text-error', { timeout: 60000 }).contains(
        'Empty targetNamespace denied, because allowedTargetNamespaces restriction is present',
      );

      // Edit GitRepo by adding allowed target namespace.
      cy.fleetNamespaceToggle('fleet-local');
      cy.addFleetGitRepo({ repoName, allowedTargetNamespace, editConfig: true });
      cy.clickButton('Save');
      cy.verifyTableRow(0, 'Active', repoName);
      cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

      // Verify application is created in allowed namespace.
      cy.accesMenuSelection('local', 'Workloads', 'Pods');
      cy.nameSpaceMenuToggle(allowedTargetNamespace);
      cy.filterInSearchBox(appName);
      cy.get('.col-link-detail').contains(appName).should('be.visible');

      cy.deleteAllGitRepoRestrictions();
    },
  );

  // Fleet-153 lives in special_fleet_tests.spec.ts (@special): its failures were
  // cascading into every test below it in this file on Rancher 2.12.
});

describe('Test Fleet `doNotDeploy: true` skips deploying resources to clusters.', { tags: '@p1_2' }, () => {
  const key = 'key_resources';
  const value = 'deploy_true';
  const addDeployLabelToAllClusters = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name in (${dsAllClusterList.join(',')})' ${key}=${value} {enter}`;
  const removeDeployLabelFromAllClusters = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
    'management.cattle.io/cluster-display-name in (${dsAllClusterList.join(',')})' ${key}- {enter}`;

  beforeEach('Cleanup leftover Cluster labels if any.', () => {
    cy.executeKubectlCommand(removeDeployLabelFromAllClusters);
  });

  it(
    qase(
      88,
      "Fleet-88: Test bundle did not get deployed when 'doNotDeploy' value set to `true` option is used in the 'fleet.yaml' file.",
    ),
    { tags: '@fleet-88' },
    () => {
      // The GitRepoRestrictions tests above (e.g. Fleet-41) can leave a restriction behind if
      // they fail mid-way, which would otherwise block every GitRepo created below this point.
      cy.deleteAllGitRepoRestrictions();

      const repoName = 'test-donot-deploy-true';
      const path = 'qa-test-apps/do-not-deploy/true';
      let gitRepoWord = 'git repo';

      if (supported_versions_212_and_above.some((r) => r.test(rancherVersion))) {
        gitRepoWord = 'GitRepo';
      }

      // Assign label (similar to label mentioned in fleet.yaml file.) to all the clusters
      // i.e. imported-0, imported-1 and imported-2 using kubectl command in terminal.
      cy.executeKubectlCommand(addDeployLabelToAllClusters);

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
      cy.clickButton('Create');

      // Verify GitRepo is not targeting to any clusters as doNotDeploy is set true.
      cy.verifyTableRow(0, 'Active', repoName);
      cy.contains(repoName).click();
      cy.get('.primaryheader > h1, h1 > span.resource-name.masthead-resource-title')
        .contains(repoName)
        .should('be.visible');
      cy.get("[data-testid='banner-content']")
        .should('exist')
        .contains(`This ${gitRepoWord} is not targeting any clusters`);

      // Verify nginx application not deployed clusters as doNotDeploy is set true.
      dsAllClusterList.forEach((dsCluster) => {
        // 'false' option in below command is used to check the absence of given resource.
        cy.checkApplicationStatus('nginx-donot-deploy', dsCluster, 'All Namespaces', false);
      });
    },
  );
});

describe('Test Fleet `doNotDeploy: false` will deploy resources to all clusters.', { tags: '@p1_2' }, () => {
  it(
    qase(89, 'Fleet-89: Test bundle gets deploy to all clusters when `doNotDeploy: false` is used in the fleet.yaml.'),
    { tags: '@fleet-89' },
    () => {
      const repoName = 'test-donot-deploy-false';
      const path = 'qa-test-apps/do-not-deploy/false';

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
      cy.clickButton('Create');
      cy.verifyTableRow(0, 'Active', repoName);
      cy.checkGitRepoStatus(repoName, '1 / 1', '3 / 3');

      // Verify nginx application is deployed on all clusters as doNotDeploy is set false.
      dsAllClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus('nginx-donot-deploy', dsCluster, 'All Namespaces');
      });
    },
  );
});

if (!/\/2\.11/.test(Cypress.expose('rancher_version')) && !/\/2\.12/.test(Cypress.expose('rancher_version'))) {
  describe('Test Git App with Fleet', { tags: '@p1_2' }, () => {
    it(qase(199, 'Fleet-199: Test Git App deployment using Fleet.'), { tags: '@fleet-199' }, () => {
      const github_app_id = Cypress.expose('gh_app_id');
      const github_app_installation_id = Cypress.expose('gh_app_installation_id');
      const github_app_private_key = Cypress.expose('gh_app_private_key');

      // Create secret from UI
      cy.accesMenuSelection('local', 'Storage', 'Secrets');
      cy.nameSpaceMenuToggle('All Namespaces');
      cy.clickButton('Create');
      cy.get('div.title.with-description').contains('Opaque').should('be.visible').click();
      cy.get('div[data-testid="name-ns-description-namespace"]').should('exist').click();

      // This is necessary to select 'fleet-local' from the dropdown and not 'cattle-fleet-local-system' option
      cy.contains('div.vs__option-kind', 'fleet-local ').should('exist').click();
      cy.typeValue('Name', 'github-app-secret');

      // 2.16 dropped section[id='data'] in favor of a data-testid on the tab-panel.
      cy.get(
        "section[id='data'] input[placeholder='e.g. foo'], section[data-testid='tab-panel-data'] input[placeholder='e.g. foo']",
      ).type('github_app_id');
      cy.get(
        "section[id='data'] textarea[placeholder='e.g. bar'], section[data-testid='tab-panel-data'] textarea[placeholder='e.g. bar']",
      ).type(github_app_id);
      cy.clickButton('Add');

      cy.get(
        "section[id='data'] input[placeholder='e.g. foo'], section[data-testid='tab-panel-data'] input[placeholder='e.g. foo']",
      )
        .eq(1)
        .type('github_app_installation_id');
      cy.get(
        "section[id='data'] textarea[placeholder='e.g. bar'], section[data-testid='tab-panel-data'] textarea[placeholder='e.g. bar']",
      )
        .eq(1)
        .type(github_app_installation_id);
      cy.clickButton('Add');

      cy.get(
        "section[id='data'] input[placeholder='e.g. foo'], section[data-testid='tab-panel-data'] input[placeholder='e.g. foo']",
      )
        .eq(2)
        .type('github_app_private_key');
      cy.get(
        "section[id='data'] textarea[placeholder='e.g. bar'], section[data-testid='tab-panel-data'] textarea[placeholder='e.g. bar']",
      )
        .eq(2)
        .type(github_app_private_key, false);
      cy.wait(2000);
      cy.clickButton('Create');

      // Create GitRepo and validate active status
      cy.addFleetRepoFromYaml('assets/gitapp-test/fleet.yaml');
      cy.verifyTableRow(0, 'Active', '1/1');
    });
  });
}

if (!/\/2\.11/.test(Cypress.expose('rancher_version'))) {
  describe('Test availability of annotation created-by-user-id in YAML not in UI.', { tags: '@p1_2' }, () => {
    it(
      qase(
        192,
        'Fleet-192: Test username to log messages, created resources and user-id is only available in YAML not in UI.',
      ),
      { tags: '@fleet-192' },
      () => {
        const repoName = 'test-created-by-user-id';

        cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Active', repoName);
        cy.contains(repoName).click();

        // Get the YAML view of GitRepo by clicking on Show Configuration.
        // Verify annotation 'fleet.cattle.io/created-by-user-id: user-' is present on GitRepo YAML.
        cy.clickButton('Show Configuration');
        cy.get('[data-testid="btn-yaml-tab"]').contains('YAML').click();
        cy.contains('fleet.cattle.io/created-by-user-id: user-').should('be.visible');

        cy.clickButton('Close');

        // Verify annotation 'fleet.cattle.io/created-by-user-id: user-' is present on Bundle YAML.
        cy.continuousDeliveryBundlesMenu();
        cy.filterInSearchBox(repoName);

        // Click the Name link; 2.16's query box also contains the filter text.
        cy.get('td.col-link-detail a').contains(repoName).click();

        cy.clickButton('Show Configuration');
        cy.get('[data-testid="btn-yaml-tab"]').contains('YAML').click();

        cy.contains('fleet.cattle.io/created-by-user-id: user-').should('be.visible');

        cy.clickButton('Close');
      },
    );
  });
}

describe('Test helm chart dependency download with `disableDependencyUpdate: true/false`', { tags: '@p1_2' }, () => {
  it(
    qase(
      129,
      'Fleet-129: Test dependency should be downloaded along with the application when `disableDependencyUpdate` is set to `true` in `fleet.yaml`.',
    ),
    { tags: '@fleet-129' },
    () => {
      const repoName = 'test-disable-dependency-false-helm-chart';
      const path = 'qa-test-apps/disable-dependency-update/true';

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
      cy.clickButton('Create');
      cy.verifyTableRow(0, 'Active', repoName);

      // Dependency will not installed, due to which resources count does not include dependencies in it.
      cy.checkGitRepoStatus(repoName, '1 / 1', '3 / 3');

      // Verify `nginx` dependency is not installed as `disableDependencyUpdate` is set to `true`.
      dsAllClusterList.forEach((dsCluster) => {
        // 'false' option in below command is used to check the absence of given resource.
        cy.checkApplicationStatus('no-dependency-download-nginx', dsCluster, 'All Namespaces', false);
      });
    },
  );

  it(
    qase(
      130,
      'Fleet-130: Test dependency should be downloaded along with the application when `disableDependencyUpdate` is set to `false` in `fleet.yaml`.',
    ),
    { tags: '@fleet-130' },
    () => {
      const repoName = 'test-disable-dependency-true-helm-chart';
      const path = 'qa-test-apps/disable-dependency-update/false';
      const timeout = 40000;

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
      cy.clickButton('Create');
      cy.verifyTableRow(0, 'Active', repoName);

      // Dependency will get installed, due to which resources count includes dependencies in it.
      cy.checkGitRepoStatus(repoName, '1 / 1', '18 / 18', { timeout: timeout });

      // Verify `nginx` dependency is installed as `disableDependencyUpdate` is set to `false`.
      dsAllClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus('no-dependency-download-nginx', dsCluster, 'All Namespaces');
      });
    },
  );
});

describe(
  'Test GitRepo state for missing resources with and without `diff` used in `fleet.yaml`',
  { tags: '@p1_2' },
  () => {
    it(
      qase(
        179,
        `FLEET-179: Test GitRepo shows 'Modified' state for missing resources without using 'diff' in 'fleet.yaml'`,
      ),
      { tags: '@fleet-179' },
      () => {
        const repoName = 'ds-cluster-fleet-179';
        const pathWithoutDiff = 'qa-test-apps/ignore-missing-resources/without-diff';

        // Create GitRepo without diff which will not ignore missing resources.
        cy.fleetNamespaceToggle('fleet-default');
        cy.continuousDeliveryMenuSelection();
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path: pathWithoutDiff });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Modified', repoName);
        cy.checkGitRepoStatus(repoName, '0 / 1', '3 / 6', { repoStatus: 'Modified' });
      },
    );

    it(
      qase(442, `FLEET-442: Test GitRepo shows 'Active' state for missing resources when using 'diff' in 'fleet.yaml'`),
      { tags: '@fleet-442' },
      () => {
        const repoName = 'ds-cluster-fleet-442';
        const pathWithDiff = 'qa-test-apps/ignore-missing-resources/with-diff';

        // Create GitRepo with diff which will ignore missing resources.
        cy.fleetNamespaceToggle('fleet-default');
        cy.continuousDeliveryMenuSelection();
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path: pathWithDiff });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Active', repoName);
        cy.checkGitRepoStatus(repoName, '1 / 1', '6 / 6');
      },
    );
  },
);

describe('Test bundle deploy with overrideTargets by label availability on clusters.', { tags: '@p1_2' }, () => {
  it(
    qase(
      92,
      'Fleet-92: Test bundle did not get deployed on the target mentioned in the GitRepo when `overrideTargets` is set in the `fleet.yaml` when label is missing on cluster.',
    ),
    { tags: '@fleet-92' },
    () => {
      const repoName = 'test-override-targets';
      const path = 'qa-test-apps/overrideTargets';

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
      cy.clickButton('Create');
      cy.verifyTableRow(0, 'Active', repoName);

      // Verify that the GitRepo is not targeting any cluster
      // due to the absence of the label specified in `overrideTargets`.
      cy.verifyTableRow(0, 'Active', repoName);
      cy.contains(repoName).click();
      cy.get('[data-testid="banner-content"]')
        .should('be.visible')
        .invoke('text')
        .should('match', /This\s+git\s*repo\s+is not targeting any clusters/i);

      // Verify `nginx-override-test` deployment/pod is not present on clusters.
      dsAllClusterList.forEach((dsCluster) => {
        // 'false' option in below command is used to check the absence of given resource.
        cy.checkApplicationStatus('nginx-override-test', dsCluster, 'All Namespaces', false);
      });
    },
  );

  it(
    qase(
      93,
      'Fleet-93: Test bundle gets deployed on the target mentioned in the GitRepo provided that `overrideTargets` is present in the `fleet.yaml` after adding label on cluster.',
    ),
    { tags: '@fleet-93' },
    () => {
      const repoName = 'test-override-targets-with-label';
      const path = 'qa-test-apps/overrideTargets';
      const addOverrideLabelToAllClusters = `kubectl label -n fleet-default clusters.fleet.cattle.io -l \
        'management.cattle.io/cluster-display-name in (${dsAllClusterList.join(',')})' env=override {enter}`;
      const removeOverrideLabelFromAllClusters = `kubectl label clusters.management.cattle.io --all env-{enter}`;

      cy.addFleetGitRepo({ repoName, repoUrl, branch, path });
      cy.clickButton('Create');
      cy.verifyTableRow(0, 'Active', repoName);

      // Verify that the GitRepo is not targeting any cluster
      // due to the absence of the label specified in `overrideTargets`.
      cy.verifyTableRow(0, 'Active', repoName);
      cy.contains(repoName).click();
      cy.get('[data-testid="banner-content"]')
        .should('be.visible')
        .invoke('text')
        .should('match', /This\s+git\s*repo\s+is not targeting any clusters/i);

      // Assign label (similar to label mentioned in fleet.yaml file.) to all the clusters
      // i.e. imported-0, imported-1 and imported-2 using kubectl command in terminal.
      cy.executeKubectlCommand(addOverrideLabelToAllClusters);

      //Toggle Fleet namespace on cluster page to `fleet-default` if not being selected already.
      cy.continuousDeliveryMenuSelection();
      cy.fleetNamespaceToggle('fleet-default');

      cy.verifyTableRow(0, 'Active', repoName);
      cy.checkGitRepoStatus(repoName, '1 / 1', '3 / 3');

      // Verify `nginx-override-test` deployment/pod is present on All clusters with label.
      dsAllClusterList.forEach((dsCluster) => {
        cy.checkApplicationStatus('nginx-override-test', dsCluster, 'All Namespaces');
      });

      // Remove assigned label (similar to label mentioned in fleet.yaml file.) from All the clusters using terminal.
      cy.executeKubectlCommand(removeOverrideLabelFromAllClusters);
    },
  );
});

describe('Validate bundleDeployment labels and status.resources', { tags: '@p1_2' }, () => {
  const CLUSTER_LABEL_KEY = 'fleet.cattle.io/cluster';

  it(
    qase(84, 'Fleet-84: Validate bundleDeployments have correct fleet.cattle.io/cluster labels for all clusters'),
    { tags: '@fleet-84' },
    () => {
      const clusterMap: Record<string, string> = {}; // Map clusterID -> displayName

      // Step 1: Collect all cluster IDs (only navigate Cluster Management once)
      cy.accesMenuSelection('Cluster Management', 'Clusters');

      cy.wrap(dsAllClusterList).each((displayName: any) => {
        cy.get('input.search-box, .search-box input, [data-testid="table-views-query"]').should('be.visible').clear();
        cy.wait(500);
        cy.filterInSearchBox(displayName);
        cy.wait(500);

        cy.get('tr.main-row').find('span.cluster-link a').click();

        cy.get('body')
          .invoke('text')
          .then((pageText) => {
            const match = pageText.match(/(c-[a-z0-9-]+)/);
            if (match) {
              const clusterID = match[1];
              clusterMap[clusterID] = displayName;
              cy.log(`Mapped: ${clusterID} → ${displayName}`);
            }
          });

        cy.clickNavMenu(['Clusters']);
      });

      // Step 2: Navigate to BundleDeployments once and verify all
      cy.accesMenuSelection('local');
      cy.clickNavMenu(['More Resources', 'Fleet', 'BundleDeployments']);
      cy.nameSpaceMenuToggle('All Namespaces');

      cy.wrap(Object.keys(clusterMap)).each((clusterID: any) => {
        const displayName = clusterMap[clusterID];
        const bundleName = `fleet-agent-${clusterID}`;

        cy.filterInSearchBox(bundleName);
        cy.verifyTableRow(0, bundleName);

        cy.get('td.col-link-detail > span').contains(bundleName).click();

        cy.contains(`${CLUSTER_LABEL_KEY}: ${clusterID}`).should('be.visible');

        cy.log(`✓ For cluster ${displayName} (${clusterID}): Label ${CLUSTER_LABEL_KEY}: ${clusterID} is present`);

        cy.go('back');
      });
    },
  );

  it(
    qase(
      81,
      'Fleet-81: Validate bundleDeployment "status.resources" contain nginx-keep deployment with correct properties',
    ),
    { tags: '@fleet-81' },
    () => {
      const repoName = 'test-bundle-deployment-resources-81';

      // Create GitRepo from YAML
      cy.continuousDeliveryMenuSelection();
      cy.fleetNamespaceToggle('fleet-local');
      cy.clickNavMenu(['Resources']);
      cy.clickNavMenu(['Git Repos']);
      cy.wait(1000);
      cy.clickButton('Add Repository');
      cy.wait(1000);
      cy.clickButton('Edit as YAML');
      cy.addYamlFile('assets/git-repo-bundle-deployment-status-resources.yaml');
      cy.clickButton('Create');
      cy.verifyTableRow(0, 'Active', repoName);
      cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

      // Navigate to BundleDeployments
      cy.accesMenuSelection('local');
      cy.nameSpaceMenuToggle('All Namespaces');
      cy.clickNavMenu(['More Resources', 'Fleet', 'BundleDeployments']);

      // Search for the bundle created by our GitRepo
      cy.filterInSearchBox(repoName);
      cy.get('td.col-link-detail > span').contains(repoName).click();

      // The detail page's resources section loads asynchronously, so wait for
      // the content to render and scroll it into view rather than scrolling to a
      // guessed page bottom before the content exists.
      // Verify the deployment resource details in order: apiVersion, createdAt, kind, name, namespace
      cy.contains('apiVersion: apps/v1', { timeout: 30000 }).scrollIntoView().should('be.visible');
      cy.contains(/createdAt:\s*'?\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z'?/).should('be.visible');
      cy.contains('kind: Deployment').scrollIntoView().should('be.visible');
      cy.contains(`name: ${appName}`).scrollIntoView().should('be.visible');
      cy.contains(`namespace: ${appName}`).scrollIntoView().should('be.visible');
    },
  );
});

describe('Validate GitRepo perClusterResourceCounts - Resource States', { tags: '@p1_2' }, () => {
  // Helper function to open GitRepo YAML view
  const openGitRepoYaml = (repoName: string, navigateFirst: boolean = false) => {
    if (navigateFirst) {
      cy.continuousDeliveryMenuSelection();
      cy.fleetNamespaceToggle('fleet-default');
    }
    cy.contains(repoName).click();
    cy.clickButton('Show Configuration');
    cy.get('[data-testid="btn-yaml-tab"]').contains('YAML').click();
    cy.contains('perClusterResourceCounts:').scrollIntoView().should('be.visible');
  };

  it(
    qase(
      167,
      'Fleet-167: Validate GitRepo status.perClusterResourceCounts shows correct resource counts for each cluster',
    ),
    { tags: '@fleet-167' },
    () => {
      const repoName = 'test-per-cluster-resource-counts';

      // Get actual cluster IDs from the system
      cy.getClusterIds(dsAllClusterList).then((clusterMap) => {
        // Create GitRepo from YAML
        cy.addFleetRepoFromYaml(
          'assets/per-cluster-resource-counts/git-repo-per-cluster-resource-counts.yaml',
          'fleet-default',
        );
        cy.verifyTableRow(0, 'Active', repoName);
        cy.checkGitRepoStatus(repoName, '1 / 1', '3 / 3');

        // Navigate to GitRepo YAML view
        openGitRepoYaml(repoName);

        // Get YAML text and validate each cluster
        cy.getYamlEditorValue().then((yamlText) => {
          const clusterIDs = Object.keys(clusterMap);

          // Loop through each cluster ID and validate complete structure
          cy.wrap(clusterIDs).each((clusterID: any) => {
            const displayName = clusterMap[clusterID];
            const clusterKey = `fleet-default/${clusterID}:`;

            // Verify cluster ID exists in perClusterResourceCounts
            expect(yamlText).to.include(clusterKey, `Should contain ${clusterKey} for ${displayName}`);

            // Extract this cluster's section from YAML
            const clusterIndex = yamlText.indexOf(clusterKey);
            const remainingText = yamlText.substring(clusterIndex);
            const nextClusterMatch = remainingText.indexOf('fleet-default/c-', 1);
            const readyClustersMatch = remainingText.indexOf('readyClusters:');

            let endIndex = yamlText.length;
            if (nextClusterMatch > 0) {
              endIndex = clusterIndex + nextClusterMatch;
            } else if (readyClustersMatch > 0) {
              endIndex = clusterIndex + readyClustersMatch;
            }

            const clusterSection = yamlText.substring(clusterIndex, endIndex);

            // Validate key fields for this cluster (error states will be tested separately)
            expect(clusterSection).to.match(/desiredReady:\s*1/, `${displayName} should have desiredReady: 1`);
            expect(clusterSection).to.match(/ready:\s*1/, `${displayName} should have ready: 1`);

            cy.log(`✓ Validated ${displayName} (${clusterID}): desiredReady: 1, ready: 1`);
          });

          // After loop, verify readyClusters count
          const readyClustersMatch = yamlText.match(/readyClusters:\s*(\d+)/);
          const readyClustersValue = readyClustersMatch ? parseInt(readyClustersMatch[1]) : 0;
          expect(readyClustersValue).to.equal(3, 'Should have readyClusters: 3');
        });

        cy.clickButton('Close');
      });
    },
  );

  it(
    qase(464, 'Fleet-464: Validate GitRepo shows modified state when deployed resource is modified'),
    { tags: '@fleet-464' },
    () => {
      const repoName = 'test-modified-state';
      const targetCluster = dsFirstClusterName; // Only deploy to imported-0

      // Create GitRepo targeting only one cluster
      cy.addFleetRepoFromYaml('assets/per-cluster-resource-counts/git-repo-modified-state.yaml', 'fleet-default');
      cy.verifyTableRow(0, 'Active', repoName);
      cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

      // Verify initial state
      openGitRepoYaml(repoName);

      cy.getYamlEditorValue().then((yamlText) => {
        // Verify initial counts - only check important fields
        expect(yamlText).to.include('ready: 1', 'Should initially have ready: 1');
        expect(yamlText).to.include('desiredReady: 1', 'Should have desiredReady: 1');

        const readyClustersMatch = yamlText.match(/readyClusters:\s*(\d+)/);
        const readyClustersValue = readyClustersMatch ? parseInt(readyClustersMatch[1]) : 0;
        expect(readyClustersValue).to.equal(1, 'Should initially have readyClusters: 1');

        cy.log(`✓ Initial state verified: ready: 1, readyClusters: 1`);
      });

      cy.clickButton('Close');

      // Modify the deployed resource
      cy.log(`Modifying deployment on ${targetCluster}`);
      cy.executeKubectlCommand(`kubectl scale deployment nginx-keep --replicas=2 -n nginx-keep {enter}`, targetCluster);

      // Wait for Fleet to detect the drift
      cy.wait(10000);

      // Navigate back and verify modified state
      openGitRepoYaml(repoName, true);

      // Verify modified state
      cy.getYamlEditorValue().then((yamlText) => {
        // Verify the key change: modified: 1 (other fields decrease as expected)
        expect(yamlText).to.include('modified: 1', 'Should have modified: 1 after modification');
        expect(yamlText).to.include('desiredReady: 1', 'Should still have desiredReady: 1');

        const readyClustersMatch = yamlText.match(/readyClusters:\s*(\d+)/);
        const readyClustersValue = readyClustersMatch ? parseInt(readyClustersMatch[1]) : 0;
        expect(readyClustersValue).to.equal(0, 'Should have readyClusters: 0 after modification');

        cy.log(`✓ Modified state verified: modified: 1, readyClusters: 0`);
      });

      cy.clickButton('Close');
    },
  );

  it(
    qase(465, 'Fleet-465: Validate GitRepo shows missing state when deployed resource is deleted'),
    { tags: '@fleet-465' },
    () => {
      const repoName = 'test-missing-state';

      // Create GitRepo targeting only one cluster
      cy.addFleetRepoFromYaml('assets/per-cluster-resource-counts/git-repo-missing-state.yaml', 'fleet-default');
      cy.verifyTableRow(0, 'Active', repoName);
      cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

      // Verify initial state
      openGitRepoYaml(repoName);

      cy.getYamlEditorValue().then((yamlText) => {
        expect(yamlText).to.include('ready: 1', 'Should initially have ready: 1');
        expect(yamlText).to.include('desiredReady: 1', 'Should have desiredReady: 1');

        const readyClustersMatch = yamlText.match(/readyClusters:\s*(\d+)/);
        const readyClustersValue = readyClustersMatch ? parseInt(readyClustersMatch[1]) : 0;
        expect(readyClustersValue).to.equal(1, 'Should initially have readyClusters: 1');

        cy.log(`✓ Initial state verified: ready: 1, readyClusters: 1`);
      });

      cy.clickButton('Close');

      // Delete the deployed resource
      cy.log(`Deleting deployment on ${dsSecondClusterName}`);
      cy.executeKubectlCommand(`kubectl delete deployment nginx-keep -n nginx-keep {enter}`, dsSecondClusterName);

      // Wait for Fleet to detect the missing resource
      cy.wait(10000);

      // Navigate back and verify missing state
      openGitRepoYaml(repoName, true);

      // Verify missing state
      cy.getYamlEditorValue().then((yamlText) => {
        // Verify the key change: missing: 1
        expect(yamlText).to.include('missing: 1', 'Should have missing: 1 after deletion');
        expect(yamlText).to.include('desiredReady: 1', 'Should still have desiredReady: 1');

        const readyClustersMatch = yamlText.match(/readyClusters:\s*(\d+)/);
        const readyClustersValue = readyClustersMatch ? parseInt(readyClustersMatch[1]) : 0;
        expect(readyClustersValue).to.equal(0, 'Should have readyClusters: 0 after deletion');

        cy.log(`✓ Missing state verified: missing: 1, readyClusters: 0`);
      });

      cy.clickButton('Close');
    },
  );

  it(
    qase(466, 'Fleet-466: Validate GitRepo shows notReady: 1 state when deployed resource has delayed readiness probe'),
    { tags: '@fleet-466' },
    () => {
      const repoName = 'test-notready-state';

      // Create GitRepo targeting only one cluster
      cy.addFleetRepoFromYaml('assets/per-cluster-resource-counts/git-repo-notready-state.yaml', 'fleet-default');
      cy.verifyTableRow(0, 'Active', repoName);

      // Wait briefly for deployment to start but not complete
      cy.wait(5000);

      // Open YAML view while pod is still starting (before readiness probe succeeds)
      openGitRepoYaml(repoName);

      cy.getYamlEditorValue().then((yamlText) => {
        // Verify notReady state appears during startup
        expect(yamlText).to.include('notReady: 1', 'Should have notReady: 1 during pod startup');
        expect(yamlText).to.include('desiredReady: 1', 'Should have desiredReady: 1');

        const readyClustersMatch = yamlText.match(/readyClusters:\s*(\d+)/);
        const readyClustersValue = readyClustersMatch ? parseInt(readyClustersMatch[1]) : 0;
        expect(readyClustersValue).to.equal(0, 'Should have readyClusters: 0 during startup');

        cy.log(`✓ NotReady state verified: notReady: 1, readyClusters: 0`);
      });

      cy.clickButton('Close');

      // Navigate back and check GitRepo status transitions to ready
      cy.continuousDeliveryMenuSelection();
      cy.fleetNamespaceToggle('fleet-default');

      // Wait for readiness probe to succeed and GitRepo to show ready state
      cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1', { timeout: 50000 });

      // Verify it eventually transitions to ready state in perClusterResourceCounts
      openGitRepoYaml(repoName);

      cy.getYamlEditorValue().then((yamlText) => {
        // After startup completes, notReady should be 0 and ready should be 1
        expect(yamlText).to.include('ready: 1', 'Should have ready: 1 after startup completes');
        expect(yamlText).to.include('desiredReady: 1', 'Should still have desiredReady: 1');

        const readyClustersMatch = yamlText.match(/readyClusters:\s*(\d+)/);
        const readyClustersValue = readyClustersMatch ? parseInt(readyClustersMatch[1]) : 0;
        expect(readyClustersValue).to.equal(1, 'Should have readyClusters: 1 after startup');

        cy.log(`✓ Final state verified: ready: 1, readyClusters: 1 (transitioned from notReady)`);
      });

      cy.clickButton('Close');
    },
  );
});

describe(
  'Old Helm release is removed within garbageCollectionInterval when bundle release name/namespace changes',
  { tags: '@p1_2' },
  () => {
    it(
      qase(140, 'Fleet-140: Test remove old release when new release is updated in fleet.yaml'),
      { tags: '@fleet-140' },
      () => {
        // Configure a short Garbage Collection (GC) interval (default 15m) via the rancher-config fleet-agent key.
        // Keep a newline right after each `{` so Cypress .type() reads it as a literal brace, not a special-key sequence.
        const patchGarbageCollectionInterval = `\
            kubectl patch configmap rancher-config \
            -n cattle-system \
            --type merge \
            -p '{
              "data": {
                "fleet-agent": "garbageCollectionInterval: 30s"
              }
            }'{enter}`;
        const pathVer1 = 'qa-test-apps/check-old-release-removal/app-version-1';
        const pathVer2 = 'qa-test-apps/check-old-release-removal/app-version-2';
        const repoName = 'test-remove-old-release';
        const release1Secret = 'sh.helm.release.v1.release1.v1';
        const release2Secret = 'sh.helm.release.v1.release2.v1';

        // Patch the rancher-config fleet-agent key to set a 30s garbage collection interval, then wait 60s for it to take effect.
        cy.executeKubectlCommand(patchGarbageCollectionInterval);
        cy.wait(60000);

        // Deploy app-version-1 -> release1 in namespace app-version-1.
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path: pathVer1, local: true });
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

        cy.accesMenuSelection('local', 'Storage', 'Secrets');
        cy.nameSpaceMenuToggle('All Namespaces');
        cy.filterInSearchBox(release1Secret);
        cy.verifyTableRow(0, 'Active', release1Secret);

        // Update the path to app-version-2, changing both the release name and namespace.
        cy.addFleetGitRepo({ repoName, path: pathVer2, editConfig: true });
        cy.clickButton('Save');
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

        // New release2 secret appears.
        cy.accesMenuSelection('local', 'Storage', 'Secrets');
        cy.nameSpaceMenuToggle('All Namespaces');
        cy.filterInSearchBox(release2Secret);
        cy.verifyTableRow(0, 'Active', release2Secret);

        // Old release1 secret is garbage-collected within the interval. Retry until it disappears
        // (30s interval + reconcile) instead of a fixed wait, so the test passes as soon as it's gone.
        cy.accesMenuSelection('local', 'Storage', 'Secrets');
        cy.nameSpaceMenuToggle('All Namespaces');
        cy.filterInSearchBox(release1Secret);
        // Scoped to rows: 2.16's query box shows the filter text itself.
        cy.contains('tr.main-row', release1Secret, { timeout: 120000 }).should('not.exist');
      },
    );
  },
);

describe(
  'Test custom namespaceLabels and namespaceAnnotations are applied to the bundle namespace from fleet.yaml file.',
  { tags: '@p1_2' },
  () => {
    it(
      qase(72, 'Fleet-72: Test as an admin user, add GitRepo having labels "new: fleet-label2" in fleet.yaml file.'),
      { tags: '@fleet-72' },
      () => {
        const repoUrl = 'https://github.com/rancher/fleet-test-data.git';
        const branch = 'test-data-ns-label-annotation';
        const repoName = 'test-namespace-labels';
        const path = 'qa-test-apps/namespace-labels-annotations';
        const namespaceName = 'my-labeled-namespace';

        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

        cy.accesMenuSelection('local', 'Projects/Namespaces');
        cy.filterInSearchBox(namespaceName);
        cy.verifyTableRow(0, 'Active', namespaceName);

        cy.open3dotsMenu(namespaceName, 'Edit YAML');
        // Read the full YAML via getYamlEditorValue (CodeMirror only renders visible lines).
        cy.getYamlEditorValue().then((yamlText) => {
          expect(yamlText.includes('env: test'), 'Namespace should carry the configured namespaceLabels').to.eq(true);
          expect(yamlText.includes('pod: deny'), 'Namespace should carry the configured namespaceAnnotations').to.eq(
            true,
          );
        });
      },
    );
  },
);

describe('Test "helm.sh/resource-policy: keep" annotation is added to CRDs only.', { tags: '@p1_2' }, () => {
  it(
    qase(149, 'Fleet-149: Test "helm/resource-policy" was set to keep when installing helm charts via fleet'),
    { tags: '@fleet-149' },
    () => {
      const basePath = 'qa-test-apps/helm-resource-policy';
      const keepCrdName = 'resourcepolicykeeps.qa.fleet.cattle.io';
      const deleteCrdName = 'resourcepolicydeletes.qa.fleet.cattle.io';
      const configMapName = 'resource-policy-cm';
      const serviceName = 'resource-policy-svc';
      const keepRepoName = 'test-resource-policy-keep';
      const deleteRepoName = 'test-resource-policy-delete';

      // deleteCRDResources unset (defaults to false): only the CRD is annotated.
      cy.addFleetGitRepo({ repoName: keepRepoName, repoUrl, branch, path: `${basePath}/default`, local: true });
      cy.clickButton('Create');
      cy.checkGitRepoStatus(keepRepoName, '1 / 1', '3 / 3');
      cy.checkResourcePolicyAnnotation({
        crdName: keepCrdName,
        serviceName,
        configMapName,
        annotationOnCrd: true,
      });

      // The kept CRD outlives its GitRepo by design, so remove it before the next
      // scenario; a leftover would break Helm release ownership on re-runs.
      cy.deleteAllFleetRepos();
      cy.executeKubectlCommand(`kubectl delete crd ${keepCrdName} --ignore-not-found {enter}`);

      // deleteCRDResources: true: nothing is annotated, not even the CRD.
      cy.addFleetGitRepo({
        repoName: deleteRepoName,
        repoUrl,
        branch,
        path: `${basePath}/delete-crd-resources`,
        local: true,
      });
      cy.clickButton('Create');
      cy.checkGitRepoStatus(deleteRepoName, '1 / 1', '3 / 3');
      cy.checkResourcePolicyAnnotation({
        crdName: deleteCrdName,
        serviceName,
        configMapName,
        annotationOnCrd: false,
      });
    },
  );
});

// AgentVersionUpToDate condition on Fleet clusters since v0.17.0-alpha.1 (Rancher 2.16), main only.
if (isRancherVersionAtLeast(16)) {
  describe('Test AgentVersionUpToDate condition on Fleet clusters.', { tags: '@p1_2' }, () => {
    it(
      qase(497, 'Fleet-497: Test Fleet clusters report AgentVersionUpToDate=True without affecting Ready.'),
      { tags: '@fleet-497' },
      () => {
        const conditionRows = 'section#conditions tbody tr, section[data-testid="tab-panel-conditions"] tbody tr';

        // Local cluster (fleet-local) and one downstream (fleet-default); same check on each.
        [
          { workspace: 'fleet-local', clusterName: 'local' },
          { workspace: 'fleet-default', clusterName: dsFirstClusterName },
        ].forEach(({ workspace, clusterName }) => {
          cy.continuousDeliveryMenuSelection();
          cy.fleetNamespaceToggle(workspace);
          cy.clickNavMenu(['Clusters']);
          cy.filterInSearchBox(clusterName);
          cy.verifyTableRow(0, 'Active', clusterName);
          cy.get('td.col-link-detail a').contains(clusterName).click();

          // Informational condition is True and leaves cluster readiness untouched.
          cy.get('ul[role="tablist"]').contains('Conditions').click();
          cy.contains(conditionRows, 'AgentVersionUpToDate').should('contain', 'True');
          cy.contains(conditionRows, 'Ready').should('contain', 'True');
        });
      },
    );
  });
}

// Fleet labels deployed resources with their source since v0.17.0-alpha.7 (Rancher 2.16+), main only.
if (isRancherVersionAtLeast(16)) {
  describe('Test resources deployed by Fleet are labelled with their source.', { tags: '@p1_2' }, () => {
    it(
      qase(
        498,
        'Fleet-498: Test GitRepo resources carry managed-by labels, correctDrift ignores them and fleet-agent is not labelled.',
      ),
      { tags: '@fleet-498' },
      () => {
        const repoName = 'test-managed-by-labels';

        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, correctDrift: 'yes', local: true });
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

        // The nginx-keep Deployment from the GitRepo carries all three source labels.
        cy.checkManagedByLabels({ resourceName: appName, kind: 'gitrepo', name: repoName, namespace: 'fleet-local' });

        // fleet-agent is not deployed from a GitRepo/HelmOp, so it must not be labelled.
        cy.checkAnnotationInYaml('fleet-agent', 'fleet.cattle.io/managed-by-kind', false);

        // With correctDrift enabled the labels must not be treated as drift (no Modified state).
        cy.continuousDeliveryMenuSelection();
        cy.fleetNamespaceToggle('fleet-local');
        cy.filterInSearchBox(repoName);
        cy.verifyTableRow(0, 'Active', repoName);
      },
    );

    it(qase(499, 'Fleet-499: Test HelmOp resources carry managed-by labels.'), { tags: '@fleet-499' }, () => {
      const repoName = 'test-managed-by-helmop';

      cy.addHelmOp({
        fleetNamespace: 'fleet-local',
        repoName,
        repoUrl: 'https://grafana.github.io/helm-charts',
        chart: 'grafana',
      });
      cy.verifyTableRow(0, 'Active', '1/1');

      // The grafana chart names its Deployment after the release, which is the HelmOp name.
      cy.checkManagedByLabels({ resourceName: repoName, kind: 'helmop', name: repoName, namespace: 'fleet-local' });
    });

    it(
      qase(500, 'Fleet-500: Test GitRepo resources on a downstream cluster carry the fleet-default managed-by labels.'),
      { tags: '@fleet-500' },
      () => {
        const repoName = 'test-managed-by-labels-ds';

        cy.addFleetGitRepo({
          repoName,
          repoUrl,
          branch,
          path,
          fleetNamespace: 'fleet-default',
          targetClusterName: dsFirstClusterName,
        });
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

        cy.checkManagedByLabels({
          resourceName: appName,
          clusterName: dsFirstClusterName,
          kind: 'gitrepo',
          name: repoName,
          namespace: 'fleet-default',
        });
      },
    );
  });
}

// Rancher passes Fleet workspace annotations to its namespace since v2.15.0, backported to v2.14.
if (isRancherVersionAtLeast(14)) {
  describe('Test Fleet workspace labels and annotations are passed to its namespace.', { tags: '@p1_2' }, () => {
    it(
      qase(502, 'Fleet-502: Test namespace created by a Fleet workspace carries the workspace annotations and labels.'),
      { tags: '@fleet-502' },
      () => {
        const workspaceName = 'qa-workspace-annotations';

        // Create the workspace with labels and annotations, as in the issue.
        cy.continuousDeliveryMenuSelection();
        cy.continuousDeliveryWorkspacesMenu();
        cy.clickButton('Create');
        cy.contains('Workspace:').should('be.visible');
        cy.typeValue('Name', workspaceName);
        cy.contains('Labels & Annotations').click();
        // Labels and annotations number their rows from 0 each, hence the .eq() on row 0.
        cy.clickButton('Add Label');
        cy.get('[data-testid="input-kv-item-key-0"]').eq(0).type('qa-team');
        cy.get('[data-testid="kv-item-value-0"]').eq(0).find('textarea, input').first().type('team-a');
        cy.clickButton('Add Annotation');
        cy.get('[data-testid="input-kv-item-key-0"]').eq(1).type('qa-owner');
        cy.get('[data-testid="kv-item-value-0"]').eq(1).find('textarea, input').first().type('team-a');
        cy.clickButton('Add Annotation');
        cy.get('[data-testid="input-kv-item-key-1"]').eq(0).type('qa-environment');
        cy.get('[data-testid="kv-item-value-1"]').eq(0).find('textarea, input').first().type('production');
        // KeyValue emits its rows 500ms after the last keystroke; saving sooner drops them.
        cy.wait(1000);
        cy.clickButton('Create');
        cy.filterInSearchBox(workspaceName);
        cy.verifyTableRow(0, 'Active', workspaceName);

        // The namespace carries the annotations (the fix) and the label (worked before the fix).
        cy.accesMenuSelection('local', 'Projects/Namespaces');
        cy.filterInSearchBox(workspaceName);
        cy.verifyTableRow(0, 'Active', workspaceName);
        cy.open3dotsMenu(workspaceName, 'Edit YAML');
        cy.get('.CodeMirror, .cm-editor').should('contain', 'apiVersion');
        cy.getYamlEditorValue().then((yamlText) => {
          // Collect every missing entry so one failure shows whether only the annotations are missing.
          const missing = ['qa-owner: team-a', 'qa-environment: production', 'qa-team: team-a'].filter(
            (entry) => !yamlText.includes(entry),
          );
          expect(missing, `Entries missing on namespace ${workspaceName}`).to.deep.eq([]);
        });
        cy.clickButton('Cancel');

        // Delete the workspace; its namespace goes with it.
        cy.continuousDeliveryMenuSelection();
        cy.continuousDeliveryWorkspacesMenu();
        cy.filterInSearchBox(workspaceName);
        cy.deleteAll(false);
      },
    );
  });
}

// ${ } templates in namespaceLabels / namespaceAnnotations are rendered since Fleet v0.17.0 (Rancher 2.16+).
if (isRancherVersionAtLeast(16)) {
  describe('Test templates in namespaceLabels and namespaceAnnotations of fleet.yaml.', { tags: '@p1_2' }, () => {
    const templatingPath = 'qa-test-apps/namespace-metadata-templating';

    it(
      qase(
        504,
        'Fleet-504: Test namespaceLabels and namespaceAnnotations templates are rendered with the target cluster values.',
      ),
      { tags: '@fleet-504' },
      () => {
        const repoName = 'test-ns-templating-render';
        const namespaceName = 'ns-templated';

        cy.addFleetGitRepo({ repoName, repoUrl, branch, path: `${templatingPath}/render`, local: true });
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

        // Each template field renders to the local cluster's value; none stays literal.
        cy.accesMenuSelection('local', 'Projects/Namespaces');
        cy.filterInSearchBox(namespaceName);
        cy.verifyTableRow(0, 'Active', namespaceName);
        cy.open3dotsMenu(namespaceName, 'Edit YAML');
        cy.get('.CodeMirror, .cm-editor').should('contain', 'apiVersion');
        cy.getYamlEditorValue().then((yamlText) => {
          const missing = [
            /^\s*cluster-name: local$/m,
            /^\s*cluster-namespace: fleet-local$/m,
            /^\s*cluster-label-name: local$/m,
            /^\s*example\.io\/cluster: local:p-local-myproject$/m,
          ].filter((entry) => !entry.test(yamlText));
          expect(missing, `Rendered entries missing on namespace ${namespaceName}`).to.deep.eq([]);
          expect(yamlText.includes('${'), 'Namespace should not carry a literal template').to.eq(false);
        });
        cy.clickButton('Cancel');
      },
    );

    it(
      qase(
        505,
        'Fleet-505: Test namespaceLabels template referring to a missing cluster label reports a render error.',
      ),
      { tags: '@fleet-505' },
      () => {
        const repoName = 'test-ns-templating-missing-label';

        cy.addFleetGitRepo({ repoName, repoUrl, branch, path: `${templatingPath}/missing-label`, local: true });
        cy.clickButton('Create');
        cy.verifyTableRow(0, 'Error', repoName);
        cy.contains(/namespaceLabels: key "env": failed to render template/).should('be.visible');
      },
    );

    it(
      qase(506, 'Fleet-506: Test helm.disablePreProcess keeps namespaceLabels templates literal.'),
      { tags: '@fleet-506' },
      () => {
        const repoName = 'test-ns-templating-disable-preprocess';

        cy.addFleetGitRepo({ repoName, repoUrl, branch, path: `${templatingPath}/disable-preprocess`, local: true });
        cy.clickButton('Create');
        // Not rendered, so the API server rejects the literal label value.
        cy.verifyTableRow(0, 'Err Applied', repoName);
        cy.contains(/Invalid value: "\$\{ \.ClusterName \}"/).should('be.visible');
      },
    );
  });
}

// Fleet keeps namespace metadata it does not declare (e.g. Rancher projectId) on Rancher 2.16+.
if (isRancherVersionAtLeast(16)) {
  describe('Test namespace moved into a Rancher Project stays there after Fleet redeploys.', { tags: '@p1_2' }, () => {
    const repoName = 'test-ns-project-move';
    const path = 'qa-test-apps/namespace-labels-annotations';
    const namespaceName = 'my-labeled-namespace';

    // The global beforeEach deletes the GitRepo first, so Fleet will not recreate this namespace.
    beforeEach('Drop the namespace left by a previous run, if any, and wait until it is gone.', () => {
      cy.executeKubectlCommand(`kubectl delete ns ${namespaceName} --ignore-not-found {enter}`);
      // kubectl returns while the namespace is still Terminating; wait for it to leave the UI list.
      cy.checkNamespaceInCluster(namespaceName, 'local', false, 300000);
    });

    // Fleet reconciles asynchronously after a Force Update, so re-read the YAML until it shows Fleet's
    // restored key and Rancher's project annotation, or fail once the retries run out.
    function waitForNamespaceReconcile(projectId: string, attemptsLeft: number) {
      cy.accesMenuSelection('local', 'Projects/Namespaces');
      cy.filterInSearchBox(namespaceName);
      cy.open3dotsMenu(namespaceName, 'Edit YAML');
      cy.get('.CodeMirror, .cm-editor').should('contain', 'apiVersion');
      cy.getYamlEditorValue().then((yamlText) => {
        cy.clickButton('Cancel');
        const restored = /[ \t]+pod: deny$/m.test(yamlText);
        const projectKept = new RegExp(`[ \\t]+field\\.cattle\\.io/projectId: "?${projectId}"?$`, 'm').test(yamlText);
        if (restored && projectKept) return;
        if (attemptsLeft <= 1) {
          expect(restored, 'Fleet re-applied its namespaceAnnotations').to.eq(true);
          expect(projectKept, `Namespace is still in project ${projectId}`).to.eq(true);
        }
        cy.wait(5000);
        waitForNamespaceReconcile(projectId, attemptsLeft - 1);
      });
    }

    it(
      qase(503, 'Fleet-503: Test namespace deployed by Fleet keeps its Project after GitRepo Force Update.'),
      { tags: '@fleet-503' },
      () => {
        cy.addFleetGitRepo({ repoName, repoUrl, branch, path, local: true });
        cy.clickButton('Create');
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');

        // Move the namespace Fleet created into the Default project, as a user would.
        cy.accesMenuSelection('local', 'Projects/Namespaces');
        cy.filterInSearchBox(namespaceName);
        cy.verifyTableRow(0, 'Active', namespaceName);
        cy.open3dotsMenu(namespaceName, 'Move');
        cy.get('.move-modal-card .labeled-select').should('be.visible').click();
        cy.contains('.vs__dropdown-option', 'Default').click();
        cy.clickButton('Move');

        // Capture the exact project ID the Move set. "local:p-" alone matches every project.
        cy.filterInSearchBox(namespaceName);
        cy.verifyTableRow(0, namespaceName);
        cy.open3dotsMenu(namespaceName, 'Edit YAML');
        cy.get('.CodeMirror, .cm-editor').should('contain', 'apiVersion');
        cy.getYamlEditorValue()
          .then((yamlText) => {
            const projectId = yamlText.match(/field\.cattle\.io\/projectId: "?([^"\s]+)"?/)?.[1];
            expect(projectId, 'Move set a projectId annotation').to.match(/^local:p-/);
            return projectId;
          })
          .as('projectId');
        cy.clickButton('Cancel');

        // Tamper with a key Fleet owns: restoring it later proves the redeploy re-applied namespace metadata.
        cy.executeKubectlCommand(`kubectl annotate ns ${namespaceName} pod=tampered --overwrite {enter}`);
        cy.accesMenuSelection('local', 'Projects/Namespaces');
        cy.checkAnnotationInYaml(namespaceName, 'pod: tampered');

        // Redeploy.
        cy.continuousDeliveryMenuSelection();
        cy.fleetNamespaceToggle('fleet-local');
        cy.open3dotsMenu(repoName, 'Force Update');
        cy.checkGitRepoStatus(repoName, '1 / 1', '1 / 1');
        // No UI signal for "agent re-applied namespace metadata", so poll the YAML until it shows up.
        cy.get('@projectId').then((projectId) => waitForNamespaceReconcile(projectId, 12));
      },
    );
  });
}

// Fleet sends a fleet/<version> User-Agent on Helm repository and OCI requests since v0.17.0-beta.1 (Rancher 2.16+), main only.
// This test covers the HTTP Helm repository path only (index and chart download); OCI is not covered.
if (isRancherVersionAtLeast(16)) {
  describe('Test Fleet identifies its requests with a fleet/<version> User-Agent.', { tags: '@p1_2' }, () => {
    const repoName = 'test-fleet-user-agent';
    const helmRepoNamespace = 'fleet-ua-test';
    const helmOpsCleanupCommand = `kubectl delete helmops.fleet.cattle.io ${repoName} -n fleet-local --ignore-not-found; kubectl delete ns ${helmRepoNamespace} --ignore-not-found {enter}`;

    // Drop the HelmOp and nginx namespace left by a previous or aborted run, so a retry starts clean.
    beforeEach('Cleanup leftover User-Agent test HelmOp and Helm repository if any.', () => {
      cy.executeKubectlCommand(helmOpsCleanupCommand);
      // kubectl returns while the namespace is still Terminating; wait for it to be gone so the nginx access log is fresh.
      cy.checkNamespaceInCluster(helmRepoNamespace, 'local', false, 300000);
    });

    it(
      qase(507, 'Fleet-507: Test HelmOp requests to a Helm repository carry the fleet/<version> User-Agent.'),
      { tags: '@fleet-507' },
      () => {
        const helmRepoPod = 'nginx-ua-helm-repo';

        // Dedicated Helm repository, so its access log only holds the requests made by this test.
        cy.importYaml({ clusterName: 'local', yamlFilePath: 'assets/helm-server-user-agent.yaml' });

        cy.addHelmOp({
          fleetNamespace: 'fleet-local',
          repoName,
          repoUrl: 'http://nginx-ua-service.fleet-ua-test.svc.cluster.local',
          chart: 'app',
          version: '0.1.0',
        });
        // Active 1/1 proves Fleet fetched the index and the chart from the repository.
        // Filter first: HelmOps left by earlier tests would otherwise be row 0.
        cy.filterInSearchBox(repoName);
        cy.verifyTableRow(0, 'Active', '1/1');

        // nginx logs the User-Agent of every request: both the index and the chart download come from Fleet.
        cy.checkApplicationStatus(helmRepoPod);
        cy.open3dotsMenu(helmRepoPod, 'View Logs');
        // The log view loads asynchronously, so give it more than the default 4s.
        cy.contains(/GET \/index\.yaml .*"fleet\/v\d+\.\d+\.\d+/, { timeout: 30000 }).should('exist');
        cy.contains(/GET \/app-0\.1\.0\.tgz .*"fleet\/v\d+\.\d+\.\d+/, { timeout: 30000 }).should('exist');

        // Close the log tab first: its own 'Connected' label would otherwise be matched by the kubectl terminal helper.
        cy.get('i.closer.icon, button[data-testid="wm-tab-close-button"]').click();

        // Remove the HelmOp and nginx on success; the beforeEach above covers a failed or aborted run.
        cy.deleteHelmOp(repoName);
        cy.executeKubectlCommand(`kubectl delete ns ${helmRepoNamespace} --ignore-not-found {enter}`);
      },
    );
  });
}
