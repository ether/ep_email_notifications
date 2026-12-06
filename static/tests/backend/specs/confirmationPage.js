'use strict';

const assert = require('assert').strict;
const common = require('ep_etherpad-lite/tests/backend/common');
const settings = require('ep_etherpad-lite/node/utils/Settings');

describe(__filename, function () {
  let agent;
  let savedSettings;

  before(async function () {
    agent = await common.init();
    savedSettings = settings.ep_email_notifications;
    settings.ep_email_notifications = {
      ...(savedSettings || {}),
      urlToPads: 'http://example.com/p/',
    };
  });

  after(async function () {
    settings.ep_email_notifications = savedSettings;
  });

  for (const action of ['subscribe', 'unsubscribe']) {
    it(`${action} page escapes the pad id`, async function () {
      const padId = '<img src=x onerror=alert(1)>';
      const res = await agent.get(`/p/${encodeURIComponent(padId)}/${action}=abc`)
          .expect(200)
          .expect('Content-Type', /text\/html/);
      assert(!res.text.includes('<img'), res.text);
      assert(res.text.includes('&lt;img src=x onerror=alert(1)&gt;'), res.text);
      assert(res.text.includes(
          '<a href="http://example.com/p/%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E">'),
      res.text);
    });
  }

  it('does not expand $ patterns from the pad id', async function () {
    const res = await agent.get(`/p/${encodeURIComponent('$`x')}/subscribe=abc`)
        .expect(200);
    assert(res.text.includes("Subscribing 'your email' to pad $`x"), res.text);
  });

  it('keeps the normal page for a plain pad id', async function () {
    const res = await agent.get('/p/my-pad/subscribe=abc').expect(200);
    assert(res.text.includes("Subscribing 'your email' to pad my-pad"), res.text);
    assert(res.text.includes('<div class="validationBad">'), res.text);
    assert(res.text.includes('subscription<br />'), res.text);
    assert(res.text.includes(
        '<a href="http://example.com/p/my-pad">http://example.com/p/my-pad</a>'), res.text);
  });
});
