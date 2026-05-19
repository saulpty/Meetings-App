import { action } from '@uibakery/data';

function getSettings() {
  return action('getSettings', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `SELECT setting_key, setting_value FROM app_settings ORDER BY id ASC;`,
  });
}

export default getSettings;
