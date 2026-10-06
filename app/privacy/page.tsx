import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/legal-page-shell';

export const metadata: Metadata = {
  title: 'Privacy Policy — SmartHire Hub',
  description:
    'Privacy Policy for SmartHire Hub, aligned with the City Government of Sto. Tomas, Batangas and PESO Sto. Tomas.'
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      eyebrow="PESO Sto. Tomas"
      title="Privacy Policy"
      subtitle="SmartHire Hub protects personal data in line with the Privacy Notice of the City Government of Sto. Tomas, Batangas and the Data Privacy Act of 2012."
      icon="privacy"
      intro="Last updated: September 16, 2026. This page adapts the City of Sto. Tomas privacy notice for SmartHire Hub, operated with the Public Employment Service Office (PESO) of Sto. Tomas."
      left={
        <>
          <section>
            <h2>1. Our commitment</h2>
            <p>
              The City Government of Sto. Tomas, Batangas values and respects your
              right to data privacy. We are committed to protecting the personal
              data we collect and process in accordance with Republic Act No. 10173
              — the Data Privacy Act of 2012 (DPA), its Implementing Rules and
              Regulations (IRR), and relevant issuances of the National Privacy
              Commission (NPC).
            </p>
          </section>

          <section>
            <h2>2. About this platform</h2>
            <p>
              SmartHire Hub is an AI-assisted job matching platform for public and
              private employers and job seekers in Sto. Tomas, Batangas. Personal
              data is processed to deliver PESO employment facilitation services,
              operate accounts, match applicants to jobs, and keep the service
              secure.
            </p>
          </section>

          <section>
            <h2>3. Personal data we may collect</h2>
            <ul>
              <li>Account details (name, email, role, login and verification data)</li>
              <li>
                Applicant profile information, resumes, PDS, and application
                records
              </li>
              <li>Employer and company information, including logos and job posts</li>
              <li>
                Technical and security logs (for example browser/device signals
                needed to operate the site)
              </li>
              <li>
                Cookie preferences and necessary session cookies required for
                sign-in
              </li>
            </ul>
          </section>

          <section>
            <h2>4. Purpose of processing</h2>
            <p>
              Processing of personal data shall be carried out only for legitimate
              purposes and/or in compliance with legal obligations under applicable
              laws, with appropriate organizational, physical, and technical
              security measures. We may process your personal data in order to:
            </p>
            <ol>
              <li>Comply with laws, regulations, and government issuances</li>
              <li>
                Respond to requests from public authorities or other government
                offices
              </li>
              <li>Comply with valid legal processes issued by competent authorities</li>
              <li>
                Protect the rights, safety, property, and privacy of the City
                Government of Sto. Tomas, its employees, or the general public
              </li>
              <li>
                Enable the LGU to pursue remedies or minimize damages in case of
                legal claims
              </li>
              <li>Respond to emergencies affecting public safety or welfare</li>
              <li>
                Ensure compliance with internal policies, government procedures,
                and standards
              </li>
              <li>
                Provide SmartHire Hub services such as registration, job matching,
                applications, communications, and platform security
              </li>
            </ol>
          </section>

          <section>
            <h2>5. Data retention</h2>
            <p>
              Personal data shall be retained only for as long as necessary to
              fulfill the declared, specific, and legitimate purpose, or until the
              processing relevant to such purpose has been completed. Once no
              longer needed, data shall be securely disposed of or anonymized.
            </p>
          </section>
        </>
      }
      right={
        <>
          <section>
            <h2>6. Data breach and incident response</h2>
            <p>
              In case of a personal data breach, the City Government of Sto. Tomas
              shall:
            </p>
            <ol>
              <li>Report the breach to the Data Protection Officer (DPO) within 24 hours</li>
              <li>
                Activate the Data Breach Response Team (DBRT) to assess, contain,
                and restore system integrity
              </li>
              <li>
                Notify the National Privacy Commission (NPC), and affected data
                subjects, within the period prescribed by law
              </li>
              <li>
                Implement corrective actions to prevent recurrence and mitigate
                possible harm
              </li>
            </ol>
          </section>

          <section>
            <h2>7. Rights of data subjects</h2>
            <p>As provided under the Data Privacy Act, you have the right to:</p>
            <ol>
              <li>
                Be informed of how your personal data is collected, processed, and
                protected
              </li>
              <li>Access your personal data under our custody</li>
              <li>
                Object to processing, or withdraw your consent (subject to
                limitations under the law)
              </li>
              <li>Request correction of inaccurate or outdated personal data</li>
              <li>
                Request deletion or blocking of personal data that is no longer
                necessary, unlawfully obtained, or processed without your consent
              </li>
              <li>
                File a complaint and claim compensation in case of proven damages
                due to mishandling, misuse, malicious disclosure, or improper
                disposal of your personal data
              </li>
            </ol>
          </section>

          <section>
            <h2>8. Cookies</h2>
            <p>
              SmartHire Hub uses necessary cookies to keep you signed in and to
              run the platform securely. Optional cookies may be used only with
              your consent to help improve the service. You can choose “Accept
              all” or “Necessary only” in the cookie modal. Changing browser
              settings may affect some features.
            </p>
          </section>

          <section>
            <h2>9. Contact</h2>
            <p>
              For inquiries, concerns, or complaints regarding data privacy and
              the processing of your personal data, you may contact:
            </p>
            <ul>
              <li>
                <strong>Data Protection Officer (DPO)</strong> — City Government
                of Sto. Tomas, Batangas
              </li>
              <li>
                <strong>Telephone:</strong> (043) 784-8022
              </li>
              <li>
                <strong>Email:</strong> dpo@cityofstotomas.gov.ph
              </li>
              <li>
                <strong>Office:</strong> Gov. Malvar St., Poblacion 1, City of
                Sto. Tomas, Batangas 4234
              </li>
              <li>
                <strong>Hours:</strong> Monday–Friday, 8:00 AM – 5:00 PM
              </li>
            </ul>
            <p>
              Full city privacy notice:{' '}
              <a
                href="https://cityofstotomas.gov.ph/privacy-notice/"
                target="_blank"
                rel="noopener noreferrer">
                cityofstotomas.gov.ph/privacy-notice
              </a>
            </p>
          </section>
        </>
      }
    />
  );
}
