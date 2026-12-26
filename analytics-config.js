/* Public tracking configuration. No API secrets, account tokens, or admin credentials.
 * Set the GA4 IDs only after completing the setup in ANALYTICS_SETUP.md.
 */
window.FOLDY_ANALYTICS_CONFIG = Object.freeze({
  hostname: 'foldy.lumivexsoft.com',
  measurementId: 'G-NWE0NCZCZQ',
  propertyId: '563207262',
  streamId: '16613904775',
  // Only enable once GA4 Enhanced Measurement is OFF and privacy settings verified.
  trackingEnabled: true,
  clarityProjectId: '',
  // Optional: home page only, strict masking, separate explicit consent.
  clarityEnabled: false,
  firebase: Object.freeze({
    apiKey: 'AIzaSyCS6Un0SfSWIMbqnMiA14PO6gnbUjcReMc',
    authDomain: 'foldylumivex.firebaseapp.com',
    projectId: 'foldylumivex',
    storageBucket: 'foldylumivex.firebasestorage.app',
    messagingSenderId: '532341152918',
    appId: '1:532341152918:web:f90eea02876bc1b315f6b7'
  })
});
