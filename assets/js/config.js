/* ==========================================================================
   Site configuration.
   NEVER put passwords or API secrets in this file - it is public.
   ========================================================================== */
window.KFS_CONFIG = {
  /* Analytics is switched off for now: the analytics script is not loaded on any
     page, so these IDs do nothing. To bring it back, add the analytics.js script tag
     (see tools-build/parked-analytics/README.md) and fill these in. */
  ga4MeasurementId: '',
  clarityProjectId: '',

  lead: {
    /* Lead delivery script on the server. api/lead.php emails the address set in
       api/lead-config.php - change the destination THERE, not here.
       Local preview has no PHP: leads are only logged to the browser console. */
    endpoint: 'api/lead.php',

    /* Optional EmailJS fallback. Not needed on Hostinger; leave blank. */
    emailjs: {
      publicKey: '',
      serviceId: '',
      adviserTemplateId: '',
      autoReplyTemplateId: ''
    },

    adviserEmail: 'info@kiwifinancial.co.nz',
    adviserMobile: '+64273030000'
  }
};
