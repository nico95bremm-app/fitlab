// Für die Handy-App über GitHub Pages: FITLAB_BASE=/fitlab setzt den Unterpfad.
// Ohne die Variable bleibt alles wie in app.json (normaler Start am PC).
module.exports = ({ config }) => {
  const base = process.env.FITLAB_BASE;
  if (!base) return config;
  // Alle Bildschirme in eine Datei bündeln, damit die App offline vollständig startet
  const plugins = (config.plugins ?? []).map((pl) => (pl === 'expo-router' ? ['expo-router', { asyncRoutes: false }] : pl));
  return {
    ...config,
    plugins,
    web: { ...config.web, output: 'single', name: 'FitLab', shortName: 'FitLab', themeColor: '#0A0C0F', backgroundColor: '#0A0C0F' },
    experiments: { ...config.experiments, baseUrl: base },
  };
};
