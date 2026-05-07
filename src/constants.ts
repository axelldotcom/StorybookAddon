export const ADDON_ID = 'tailwind-inspector';
export const PANEL_ID = `${ADDON_ID}/panel`;
export const EVENTS = {
  DOM_TREE:        'tw-inspector/dom-tree',    // preview → manager
  UPDATE_CLASSES:  'tw-inspector/update',       // manager → preview
  CLEAR_OVERRIDES: 'tw-inspector/clear',        // manager → preview
};
