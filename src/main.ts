import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { initializeKeycloak } from './app/services/keycloak.service';

const ssoEnabled = localStorage.getItem('sso_login_enabled') !== 'false';

if (ssoEnabled) {
  initializeKeycloak().then(() => {
    bootstrapApplication(App, appConfig)
      .catch((err) => console.error(err));
  }).catch((err) => {
    console.error('Keycloak initialization failed', err);
    // Boot anyway so the user can toggle SSO off from the UI
    bootstrapApplication(App, appConfig)
      .catch((bootErr) => console.error(bootErr));
  });
} else {
  bootstrapApplication(App, appConfig)
    .catch((err) => console.error(err));
}

const redirect = sessionStorage['redirect'];
if (redirect) {
  sessionStorage.removeItem('redirect');
  window.history.replaceState(null, '', redirect);
}