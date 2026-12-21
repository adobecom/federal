import { expect } from '@esm-bundle/chai';
import { sendKeys, sendMouse, setViewport } from '@web/test-runner-commands';
import { setMiloConfig } from '../../src/Utils/Utils';
import { setPlaceholders } from '../../src/Utils/Placeholders';
import { loadProfile } from '../../src/PostRendering/Profile/Profile.loader';
import { wirePopups } from '../../src/PostRendering/PopupWiring';

/**
 * Legacy Profile loader tests.
 *
 * Covers the signed-out sign-in button, the signed-in avatar + dropdown,
 * admin-console gating, sign-out wiring, reload, and the missing-container
 * error path. window.adobeIMS / adobeid / fetch are stubbed per test.
 */

const makeNav = () => {
  const nav = document.createElement('nav');
  const profile = document.createElement('div');
  profile.className = 'feds-profile-new';
  nav.appendChild(profile);
  document.body.appendChild(nav);
  return nav;
};

describe('Profile loader', () => {
  let nav;
  let stylesheet;
  let originalIMS;
  let originalAdobeId;
  let originalFetch;

  before(async () => {
    stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('../../src/PostRendering/Profile/profile.css', import.meta.url).href;
    await new Promise((resolve, reject) => {
      stylesheet.onload = resolve;
      stylesheet.onerror = reject;
      document.head.append(stylesheet);
    });
    try {
      setMiloConfig({
        env: { name: 'stage', adobeIO: 'io.example.com' },
        locale: { prefix: '', ietf: 'en-US' },
      });
    } catch (e) { /* singleton */ }
    try {
      setPlaceholders(Promise.resolve(new Map([
        ['sign-in', 'Sign in'],
        ['profile-button', 'Profile'],
        ['sign-out', 'Sign out'],
        ['view-account', 'View account'],
        ['go-to-admin-console', 'Go to Admin Console'],
      ])));
    } catch (e) { /* singleton */ }
  });

  after(() => stylesheet.remove());

  beforeEach(() => {
    originalIMS = window.adobeIMS;
    originalAdobeId = window.adobeid;
    originalFetch = window.fetch;
    window.adobeid = { client_id: 'test-client' };
  });

  afterEach(() => {
    window.adobeIMS = originalIMS;
    window.adobeid = originalAdobeId;
    window.fetch = originalFetch;
    if (nav && nav.parentNode) nav.parentNode.removeChild(nav);
    nav = null;
  });

  it('returns a RecoverableError when the container is missing', async () => {
    const bareNav = document.createElement('nav');
    const result = await loadProfile(bareNav, null);
    expect(result.message).to.equal('missing ".feds-profile-new" container');
  });

  for (const dir of ['ltr', 'rtl']) {
    it(`places profile spacing at the inline end in ${dir}`, () => {
      nav = makeNav();
      nav.dir = dir;
      nav.style.setProperty('--s2a-spacing-sm', '8px');
      const style = getComputedStyle(nav.querySelector('.feds-profile-new'));
      expect(style.paddingLeft).to.equal(dir === 'rtl' ? '8px' : '0px');
      expect(style.paddingRight).to.equal(dir === 'ltr' ? '8px' : '0px');
    });
  }

  describe('signed out', () => {
    beforeEach(() => {
      window.adobeIMS = { isSignedInUser: () => false };
    });

    it('renders a sign-in button and wires it to IMS signIn', async () => {
      let signInCalled = false;
      window.adobeIMS.signIn = () => { signInCalled = true; };
      nav = makeNav();

      const result = await loadProfile(nav, null);
      expect(result.reloadProfile).to.be.a('function');

      const button = nav.querySelector('.feds-signIn');
      expect(button).to.not.equal(null);
      expect(button.textContent).to.equal('Sign in');

      button.click();
      expect(signInCalled).to.equal(true);
    });
  });

  describe('sign-in dropdown stacking', () => {
    let stylesheet;
    let header;
    let signInCalls;

    before(async () => {
      stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = new URL('../../src/styles/styles.css', import.meta.url).href;
      await new Promise((resolve, reject) => {
        stylesheet.onload = resolve;
        stylesheet.onerror = reject;
        document.head.append(stylesheet);
      });
    });

    after(async () => {
      stylesheet.remove();
      await setViewport({ width: 800, height: 600 });
    });

    beforeEach(async () => {
      signInCalls = 0;
      window.adobeIMS = {
        isSignedInUser: () => false,
        signIn: () => { signInCalls += 1; },
      };
      header = document.createElement('header');
      header.className = 'global-navigation dark-font';
      header.innerHTML = `
        <nav class="localnav">
          <ul role="presentation">
            <li class="feds-menu-wrapper" id="feds-menu-wrapper">
              <button class="feds-localnav-bar" aria-expanded="false"
                aria-controls="feds-menu-wrapper">Adobe for Business Blog</button>
              <ul class="feds-gnav-items"></ul>
            </li>
          </ul>
          <div class="feds-profile-new"></div>
        </nav>`;
      document.body.append(header);
      nav = header.querySelector('nav');
      const authoredProfile = document.createElement('div');
      authoredProfile.innerHTML = `
        <div>Profile</div>
        <div><ul>
          <li><a href="?sign-in=true">Adobe CX Enterprise</a></li>
          <li><a href="#commerce">Adobe Commerce</a></li>
        </ul></div>`;
      wirePopups(header);
      await loadProfile(nav, authoredProfile);
    });

    afterEach(() => header.remove());

    for (const [label, width, compact] of [
      ['mobile', 375, false],
      ['tablet', 768, false],
      ['desktop', 1440, false],
      ['compact desktop', 1440, true],
    ]) {
      for (const scrolled of [false, true]) {
        it(`keeps both options clickable on ${scrolled ? 'scrolled ' : ''}${label}`, async () => {
          await setViewport({ width, height: 900 });
          header.classList.toggle('is-compact', compact);
          header.classList.toggle('feds-header-scrolled', scrolled);
          nav.querySelector('.feds-signIn').click();

          const dropdown = nav.querySelector('.feds-signIn-dropdown').getBoundingClientRect();
          expect(dropdown.left).to.be.at.least(0);
          expect(dropdown.right).to.be.at.most(width);
          const options = nav.querySelectorAll('.feds-signIn-dropdown li > *');
          for (const option of options) {
            const rect = option.getBoundingClientRect();
            const position = [rect.x + rect.width / 2, rect.y + rect.height / 2];
            expect(document.elementFromPoint(...position)).to.equal(option);
          }

          const first = options[0].getBoundingClientRect();
          await sendMouse({
            type: 'click',
            position: [
              Math.round(first.x + first.width / 2),
              Math.round(first.y + first.height / 2),
            ],
          });
          expect(signInCalls).to.equal(1);
          expect(nav.querySelector('.feds-localnav-bar').getAttribute('aria-expanded'))
            .to.equal('false');
        });
      }
    }

    it('supports keyboard opening, focus, sign-in activation and Escape dismissal', async () => {
      await setViewport({ width: 375, height: 900 });
      const trigger = nav.querySelector('.feds-signIn');
      trigger.focus();
      await sendKeys({ press: 'Enter' });
      expect(trigger.getAttribute('aria-expanded')).to.equal('true');
      await sendKeys({ press: 'Tab' });
      expect(document.activeElement).to.equal(
        nav.querySelector('.feds-signIn-dropdown .feds-signIn'),
      );
      await sendKeys({ press: 'Enter' });
      expect(signInCalls).to.equal(1);
      await sendKeys({ press: 'Escape' });
      expect(trigger.getAttribute('aria-expanded')).to.equal('false');
      expect(getComputedStyle(nav.querySelector('.feds-signIn-dropdown')).display)
        .to.equal('none');
    });
  });

  describe('signed in', () => {
    const profileData = {
      userId: 'user-123',
      displayName: 'Jane Doe',
      email: 'jane@adobe.com',
    };

    const stubSignedIn = ({ orgs = { organizations: [] } } = {}) => {
      window.adobeIMS = {
        isSignedInUser: () => true,
        getAccessToken: () => ({ token: 'tok' }),
        getProfile: async () => profileData,
        getOrganizations: async () => orgs,
        signOut: () => {},
      };
      window.fetch = async () => ({
        ok: true,
        json: async () => ({ images: { 138: 'https://avatar.example/x.png' } }),
      });
    };

    it('renders the avatar button and dropdown menu', async () => {
      stubSignedIn();
      nav = makeNav();

      await loadProfile(nav, null);

      const button = nav.querySelector('.feds-profile-new-button');
      expect(button).to.not.equal(null);
      expect(button.getAttribute('aria-label')).to.equal('Jane Doe');

      const img = button.querySelector('.feds-profile-new-img');
      expect(img.getAttribute('src')).to.equal('https://avatar.example/x.png');

      const menu = nav.querySelector('#feds-profile-new-menu');
      expect(menu).to.not.equal(null);
      expect(menu.querySelector('.feds-profile-new-name').textContent)
        .to.equal('Jane Doe');
      expect(menu.querySelector('.feds-profile-new-signout')).to.not.equal(null);
    });

    it('toggles aria-expanded on button click', async () => {
      stubSignedIn();
      nav = makeNav();
      await loadProfile(nav, null);

      const button = nav.querySelector('.feds-profile-new-button');
      expect(button.getAttribute('aria-expanded')).to.equal('false');
      button.click();
      expect(button.getAttribute('aria-expanded')).to.equal('true');
      button.click();
      expect(button.getAttribute('aria-expanded')).to.equal('false');
    });

    it('omits Admin Console without an admin org', async () => {
      stubSignedIn();
      nav = makeNav();
      await loadProfile(nav, null);
      const actions = nav.querySelectorAll('.feds-profile-new-action');
      // Only sign-out is present.
      expect(actions.length).to.equal(1);
    });

    it('shows Admin Console for an admin org', async () => {
      stubSignedIn({
        orgs: {
          organizations: [
            { orgType: 'DIRECT', groups: [{ role: 'GRP_ADMIN' }] },
          ],
        },
      });
      nav = makeNav();
      await loadProfile(nav, null);
      const actions = nav.querySelectorAll('.feds-profile-new-action');
      expect(actions.length).to.equal(2);
    });

    it('wires sign-out to IMS signOut', async () => {
      stubSignedIn();
      let signOutCalled = false;
      window.fetch = async () => ({
        ok: true,
        json: async () => ({ images: { 138: 'x' } }),
      });
      nav = makeNav();
      await loadProfile(nav, null);
      window.adobeIMS.signOut = () => { signOutCalled = true; };

      nav.querySelector('.feds-profile-new-signout').click();
      expect(signOutCalled).to.equal(true);
    });

    it('reloadProfile re-decorates the container', async () => {
      stubSignedIn();
      nav = makeNav();
      const result = await loadProfile(nav, null);

      expect(nav.querySelectorAll('.feds-profile-new-button').length).to.equal(1);
      await result.reloadProfile();
      expect(nav.querySelectorAll('.feds-profile-new-button').length).to.equal(1);
    });

    it('bails without rendering when the profile fetch fails', async () => {
      stubSignedIn();
      window.fetch = async () => ({ ok: false, statusText: 'Boom', url: 'u' });
      nav = makeNav();
      await loadProfile(nav, null);
      expect(nav.querySelector('.feds-profile-new-button')).to.equal(null);
    });
  });
});
