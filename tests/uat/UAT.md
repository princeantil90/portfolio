# User acceptance tests: princeantil.com

Personas:
- **Store owner (SO):** runs an Adobe Commerce, BigCommerce or Shopify store and wants AI help.
- **Hiring manager (HM):** evaluating Prince for a role or contract.
- **Mobile visitor (MV):** arrives from LinkedIn on a phone.

Each scenario maps to the automated test that proves it. Rows marked *manual* need a person's judgement.

| # | Persona | Scenario (Given / When / Then) | Automated proof |
|---|---|---|---|
| 1 | SO | Given I land on the homepage, when the page loads, then I see who Prince is, the platforms he works on, his latest project and a way to start a conversation | `site.spec.js` › homepage banner: giant first name, portrait, latest project and contact cards |
| 2 | SO | Given I'm on any page, when I press "Let's talk", then I reach the contact form | `smoke.spec.js` › primary call to action leads to the contact form |
| 3 | SO | Given I fill in the contact form with my details, when I send it, then I see a confirmation and my enquiry is kept for Prince | `site.spec.js` › contact form › a real person can send an enquiry; `leads.test.js` › forwards a valid lead / keeps leads when WordPress is not configured |
| 4 | SO | Given I make a mistake in the form, when I try to send, then I see which fields to fix | `site.spec.js` › contact form › shows inline errors before sending |
| 5 | SO | Given I take the AI readiness check, when I finish, then I get a score and can contact Prince with my result prefilled | `site.spec.js` › AI readiness quiz produces a score and a prefilled contact link |
| 6 | SO | Given I want proof of results, when I open the client showcase, then each store opens its live site safely in a new tab | `site.spec.js` › client showcase links open the live store safely |
| 7 | SO | Given I read the insights, when I filter by topic and open an article, then I see a table of contents | `site.spec.js` › blog filters by topic and articles have a table of contents |
| 8 | HM | Given I'm on the homepage, when I press "Download résumé", then the PDF downloads | `december-updates.test.jsx` › hero résumé link; `smoke.spec.js` › résumé is served as a PDF |
| 9 | HM | Given I open the footer, when I choose Certifications, then I see every certification grouped by platform with verify links where available | `december-updates.test.jsx` › certifications page and footer link |
| 10 | MV | Given I'm on a phone, when I open the menu, then I can reach every page and close the menu with Escape | `site.spec.js` › mobile menu opens, traps focus and closes with Escape |
| 11 | MV | Given any page on phone, iPad or desktop, then nothing overflows sideways | `site.spec.js` › renders without errors or horizontal overflow |
| 12 | All | Given I prefer light or dark, when I switch the theme, then it stays after a reload | `site.spec.js` › theme choice applies, stays after saving, and survives a reload |
| 13 | All | Given I use a keyboard or screen reader, then every page has no serious accessibility barriers | `a11y.spec.js` (every template, every device) |
| 14 | All | Given I follow an old or wrong link, then I get a helpful 404 page or a permanent redirect | `site.spec.js` › unknown pages return a real 404; old article URLs redirect permanently |

## Manual sign-off (Prince)

- [ ] Homepage copy, stats ("14+ years", "3× Adobe Certified Expert", "4× BigCommerce Certified") and headline are accurate
- [ ] Every client card: name, industry, platform, work description and screenshot are approved for public use
- [ ] Résumé PDF is the version you want public (it includes your phone number)
- [ ] Certifications list and dates are correct
- [ ] LinkedIn posts shown are ones you're happy to feature
- [ ] Privacy page wording reviewed (legal)
- [ ] A test enquiry reaches you once WordPress is connected (`CMS_URL`, `PA_SHARED_SECRET` set)
