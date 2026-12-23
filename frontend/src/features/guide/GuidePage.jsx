import { useEffect, useState } from 'react';
import { AGENTS, APPROVAL_TABS, FAQ } from './guideContent';
import '../../styles/guide.css';

const SECTIONS = [
  { id: 'about', label: 'About the portal' },
  { id: 'access', label: 'Getting access' },
  { id: 'demos', label: 'Running a demo' },
  { id: 'agents', label: 'The seven agents' },
  ...AGENTS.map((a) => ({ id: a.id, label: a.title.replace(' Agent', ''), sub: true })),
  { id: 'approvals', label: 'Approvals page' },
  { id: 'samples', label: 'Sample files' },
  { id: 'targets', label: 'Target systems' },
  { id: 'tips', label: 'Tips and questions' },
];

const img = (name) => `${import.meta.env.BASE_URL}guide/${name}`;

function Shot({ name, caption, narrow }) {
  return (
    <figure className={`ug-fig${narrow ? ' narrow' : ''}`}>
      <img src={img(name)} alt={caption} loading="lazy" />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Section({ id, title, icon, children }) {
  return (
    <section className="ug-section" id={`ug-${id}`}>
      <h2><i className={`fa-solid ${icon}`} aria-hidden="true"></i> {title}</h2>
      {children}
    </section>
  );
}

/** A guide to using the portal, for everyone who signs in. It does not cover the Admin page. */
export default function GuidePage() {
  const [active, setActive] = useState('about');

  useEffect(() => {
    const nodes = SECTIONS.map((s) => document.getElementById(`ug-${s.id}`)).filter(Boolean);
    if (!('IntersectionObserver' in window) || nodes.length === 0) return undefined;
    const seen = new IntersectionObserver((entries) => {
      const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (top) setActive(top.target.id.replace('ug-', ''));
    }, { rootMargin: '-80px 0px -65% 0px' });
    nodes.forEach((n) => seen.observe(n));
    return () => seen.disconnect();
  }, []);

  const go = (id) => {
    document.getElementById(`ug-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActive(id);
  };

  return (
    <section className="view-section active ug-page">
      <header className="ug-hero">
        <h1>User Guide</h1>
        <p>How to use the HR AI Agents portal, step by step, and what each agent does.</p>
      </header>

      <div className="ug-layout">
        <nav className="ug-toc" aria-label="Guide contents">
          <div className="ug-toc-title">On this page</div>
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" className={`${s.sub ? 'sub ' : ''}${active === s.id ? 'on' : ''}`} onClick={() => go(s.id)}>{s.label}</button>
          ))}
        </nav>

        <div className="ug-body">
          <Section id="about" title="About the portal" icon="fa-compass">
            <p>The portal is a working demonstration of AI agents that handle everyday HR work from start to finish. Each agent talks to the person in a chat, checks what it needs, asks a human to approve only where a decision is needed, and then does the work in the connected systems: ServiceNow for tickets, AutomationEdge for process automation, Microsoft 365 and Active Directory for accounts, and an HR management system (HRMS) for employee records.</p>
            <Shot name="flow-lifecycle.png" caption="The seven agents follow an employee from the offer to the last day." />
            <Shot name="catalog.jpg" caption="The AI Agents page: one card for each agent, each with a Live Demo button." />
            <h3>The menu on the left</h3>
            <div className="ug-table">
              <table>
                <thead><tr><th>Menu item</th><th>What it opens</th></tr></thead>
                <tbody>
                  <tr><td><b>AI Agents</b></td><td>The catalog of the seven agents. Each card has a Live Demo button.</td></tr>
                  <tr><td><b>Agent Demo</b></td><td>The chat and timeline screen where a demo runs.</td></tr>
                  <tr><td><b>Approvals</b></td><td>Where HR and managers approve or reject requests. A number shows how many are waiting.</td></tr>
                  <tr><td><b>Sample Files</b></td><td>Ready-made documents and bills to use in the demos.</td></tr>
                  <tr><td><b>HRMS</b></td><td>The HR system built into the portal that the agents read and write.</td></tr>
                  <tr><td><b>Target Systems</b></td><td>Pages that show what the agents did in HRMS, Active Directory, Microsoft 365 and ServiceNow.</td></tr>
                  <tr><td><b>User Guide</b></td><td>This page.</td></tr>
                </tbody>
              </table>
            </div>
            <p>At the bottom of the menu you see the AutomationEdge engine status (Online means the automation engine can be reached), your name, a key button to change your password, and Sign out. The top bar has a colour theme chooser and a light and dark switch.</p>
          </Section>

          <Section id="access" title="Getting access" icon="fa-key">
            <h3>Signing in</h3>
            <ol>
              <li>Open the portal address in your browser.</li>
              <li>Type your user name and password, then choose <b>Sign in</b>. Your user name is the e-mail address you registered with.</li>
              <li>The eye icon in the password box shows or hides what you typed.</li>
            </ol>
            <Shot name="login.jpg" caption="The sign-in page." narrow />
            <h3>Asking for an account</h3>
            <p>If you do not have a login yet, choose <b>Request access</b> under the Sign in button and fill in the form. All fields are required: full name, business e-mail, phone and country.</p>
            <Shot name="request-access.jpg" caption="The request-access form." narrow />
            <ol>
              <li>Choose <b>Submit request</b>. You see a message that the request was sent.</li>
              <li>An administrator reviews it.</li>
              <li>If it is approved, you receive an e-mail with your user name (your e-mail address) and a generated password.</li>
              <li>If it is not approved, you receive a short e-mail saying so.</li>
            </ol>
            <Shot name="flow-access.png" caption="From a request on the login page to the first sign-in." />
            <h3>The first sign-in</h3>
            <ol>
              <li>Sign in with the user name and password from the e-mail.</li>
              <li>The portal asks you to choose your own password before it opens. Choose one of at least 8 characters.</li>
              <li>From then on use your new password. You can change it any time with the key button at the bottom of the menu.</li>
            </ol>
            <h3>How long your access lasts</h3>
            <div className="ug-table">
              <table>
                <thead><tr><th>Kind</th><th>What it means</th><th>How it shows</th></tr></thead>
                <tbody>
                  <tr><td>Days from first sign-in</td><td>The clock starts the first time you sign in. The usual length is 13 days.</td><td>&quot;9 days left&quot;</td></tr>
                  <tr><td>Up to a fixed date</td><td>Access ends on a date the administrator picks.</td><td>&quot;9 days left&quot;</td></tr>
                  <tr><td>Permanent access</td><td>No end date, until an administrator changes the account.</td><td>&quot;Permanent access&quot;</td></tr>
                </tbody>
              </table>
            </div>
            <p>Your remaining time is shown in the menu under your name. It turns amber when 3 days or fewer are left and red when your access has ended. When it ends you can no longer sign in; ask an administrator to extend it.</p>
            <p className="ug-note"><b>Roles.</b> Everyone who signs in can run the demos, use Approvals, Sample Files and Target Systems, and change their own password. Administrators also see an Admin menu, which this guide does not cover.</p>
          </Section>

          <Section id="demos" title="Running a demo" icon="fa-play">
            <ol>
              <li>Choose <b>AI Agents</b> in the menu and find the agent you want.</li>
              <li>Choose <b>Live Demo</b> on its card. The Agent Demo page opens: the chat is on the left and the agent timeline is on the right.</li>
              <li>Choose <b>Start demo</b>, then pick how to run it.</li>
            </ol>
            <Shot name="modes.jpg" caption="After Start demo, a window offers the ways to run." />
            <div className="ug-table">
              <table>
                <thead><tr><th>Mode</th><th>What happens</th><th>Use it when</th></tr></thead>
                <tbody>
                  <tr><td><b>Auto-play, Simulated</b></td><td>The whole conversation plays by itself. Nothing real is contacted and nothing is saved.</td><td>Presenting to an audience, or trying an agent safely.</td></tr>
                  <tr><td><b>Auto-play, Live</b></td><td>The conversation plays by itself, but the steps really run against the connected systems.</td><td>Showing the real systems doing the work without typing.</td></tr>
                  <tr><td><b>Manual, Live</b></td><td>You are the person in the chat. You type, tap the suggestions and upload your own files, and the real systems do the work.</td><td>A hands-on trial, or a customer who wants to try it.</td></tr>
                </tbody>
              </table>
            </div>
            <p className="ug-note"><b>Tip.</b> Leave and Attendance, Payroll, HR Policy and Reimbursement run the same conversation in all three modes, so you can rehearse in Simulated and then repeat in Live.</p>
            <h3>Reading the screen</h3>
            <Shot name="running.jpg" caption="A demo running: the chat on the left, what the agents do behind it on the right." />
            <ul>
              <li><b>Chat (left):</b> what the person and the agent say. The suggestion buttons under the chat are what you tap in Manual mode.</li>
              <li><b>Agent timeline (right):</b> each step the agent takes, its state, and the system it is using.</li>
              <li><b>Live and Simulated tags:</b> Live means the step really ran. Simulated means it was scripted because nothing real is connected for that step.</li>
              <li><b>Rerun and Skip:</b> if a live step fails, the real message is shown with buttons to run it again or skip it.</li>
              <li><b>Waiting for approval:</b> when a human decision is needed, the demo pauses and tells you which Approvals tab to use. In a simulated run it approves itself.</li>
            </ul>
          </Section>

          <Section id="agents" title="The seven agents" icon="fa-robot">
            <p>The agents are listed in the order they appear in the catalog, which follows an employee&apos;s journey: before joining, joining, everyday HR, and leaving. In each flow picture, the colour shows who acts: blue for the employee or candidate, green for an HR or manager decision, orange for the agent working by itself.</p>
            <div className="ug-table">
              <table>
                <thead><tr><th>Agent</th><th>Needs approval?</th><th>Who takes part</th></tr></thead>
                <tbody>
                  {AGENTS.map((a) => (
                    <tr key={a.id}><td><button type="button" className="ug-link" onClick={() => go(a.id)}>{a.title}</button></td><td>{a.approval.startsWith('Yes') ? 'Yes' : 'No'}</td><td>{a.who}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          {AGENTS.map((a) => (
            <Section key={a.id} id={a.id} title={a.title} icon={a.icon}>
              <p className="ug-tag">{a.tag}</p>
              <p>{a.purpose}</p>
              <dl className="ug-facts">
                <div><dt>Who takes part</dt><dd>{a.who}</dd></div>
                <div><dt>Approval needed</dt><dd>{a.approval}</dd></div>
                <div><dt>What you get</dt><dd>{a.result}</dd></div>
              </dl>
              <h3>The process</h3>
              <Shot name={a.flow} caption={`The process flow of the ${a.title}.`} />
              <h3>Step by step</h3>
              <ol>{a.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              <Shot name={a.shot} caption={`The ${a.title} while a simulated demo runs.`} />
              <p className="ug-note"><b>Good to know.</b> {a.note}</p>
            </Section>
          ))}

          <Section id="approvals" title="Approvals page" icon="fa-clipboard-check">
            <p>Choose <b>Approvals</b> in the menu. The tabs along the top match the agents that need a human decision. The number next to the menu item shows how many items are waiting. Decided requests can be cleared from the lists; this removes them from the portal only, not from the connected systems.</p>
            {APPROVAL_TABS.map((t) => (
              <div key={t.id} className="ug-approval">
                <h3>{t.tab} tab <span className="ug-who">{t.who} decides</span></h3>
                <p>{t.what}</p>
                <Shot name={t.shot} caption={`The ${t.tab} tab.`} />
              </div>
            ))}
          </Section>

          <Section id="samples" title="Sample files" icon="fa-file-arrow-down">
            <p>Open <b>Sample Files</b> in the menu to download ready-made documents for the demos. They are fictional and marked as samples.</p>
            <div className="ug-table">
              <table>
                <thead><tr><th>Page</th><th>What it contains</th></tr></thead>
                <tbody>
                  <tr><td>Pre-Onboarding</td><td>Three candidates, each with the seven documents to upload.</td></tr>
                  <tr><td>Onboarding</td><td>Three people with Aadhaar, salary slip and EPFO documents.</td></tr>
                  <tr><td>Reimbursement</td><td>Nine sample bills of different kinds.</td></tr>
                </tbody>
              </table>
            </div>
            <Shot name="samples-pre.jpg" caption="Sample Files, Pre-Onboarding." />
          </Section>

          <Section id="targets" title="Target systems" icon="fa-bullseye">
            <p>Open <b>Target Systems</b> in the menu to see the places where the agents do their work. It holds four pages: HRMS, AD User Creation, O365 User Creation and ServiceNow. They let you check, after a demo, that the work really landed. The last three are read-only: they only show what the demos have already done, and nothing on them can be changed.</p>
            <h3>HRMS</h3>
            <p>The HRMS in the menu is the HR management system built into the portal. The agents read and write it exactly as they would a real HR system, so a demo never depends on an outside system being available. It has its own sign-in, which is filled in for you on its login page.</p>
            <Shot name="hrms-home.jpg" caption="The HRMS dashboard with quick launch buttons." />
            <ul>
              <li><b>PIM:</b> the employee list, with personal, contact, job, emergency contact, salary and attachment details.</li>
              <li><b>Leave:</b> leave types, entitlements, holidays, balances and leave requests.</li>
              <li><b>Time:</b> attendance records, with punch in and punch out.</li>
              <li><b>Claim:</b> expense events, expense types and claims.</li>
            </ul>
            <Shot name="hrms-pim.jpg" caption="PIM: the employee list." />
            <p>The first time it opens, it is filled from the portal&apos;s own employee records, so the people in the demos are already there.</p>

            <h3>AD User Creation</h3>
            <p>Lists the user accounts created in Active Directory by the onboarding demo: display name, sign-in name, department, job title, manager, when the account was created and, for people who have left, when it was disabled. The Account column shows Enabled, Disabled, Waiting, Failed or Skipped. Use the filter and search box at the top to find a person.</p>

            <h3>O365 User Creation</h3>
            <p>Lists the Microsoft 365 mailbox accounts created by the onboarding demo, with the user principal name (the sign-in e-mail), department, job title and created time. When the offboarding demo blocks a person&apos;s sign-in, the account turns to Disabled and the date appears in the Sign-in blocked column.</p>

            <h3>ServiceNow</h3>
            <p>Lists the requests and tickets the demos have raised: onboarding requests and items, laptop tickets, pre-onboarding requests, and the offboarding, asset-return and no-dues tickets. Each row shows the ticket number, type, description, person, state, which demo it came from and when it was opened. Click a row to see more detail, and use the type filter or search to narrow the list.</p>

            <p className="ug-note"><b>Tip.</b> After running a demo, open the matching page and press <b>Refresh</b> to see the new ticket or account. The pages show the demos&apos; own records, so they are filled only after you have run the demos.</p>
          </Section>

          <Section id="tips" title="Tips and questions" icon="fa-circle-question">
            <div className="ug-faq">
              {FAQ.map(([q, a]) => (
                <details key={q}><summary>{q}</summary><p>{a}</p></details>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </section>
  );
}
