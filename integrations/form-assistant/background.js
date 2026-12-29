chrome.sidePanel.setPanelBehavior({openPanelOnActionClick: true}).catch(() => {
  // Browsers without this setting can open the panel using their side-panel menu.
});
