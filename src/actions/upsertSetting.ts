import { action } from '@uibakery/data';

function upsertSetting() {
  return action('upsertSetting', 'SQL', {
    datasourceName: 'Panama SYNC DB',
    query: `
      INSERT INTO app_settings (setting_key, setting_value)
      VALUES ({{params.key}}, {{params.value}})
      ON CONFLICT (setting_key) DO UPDATE
        SET setting_value = EXCLUDED.setting_value,
            updated_at    = NOW();
    `,
  });
}

export default upsertSetting;
