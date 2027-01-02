import type { LegalDocuments } from '../legalContent.ts';

export const en: LegalDocuments = {
  privacy: {
    intro:
      'This Privacy Policy explains what data Will Freeze Together, a 2D multiplayer campfire web game, collects, why it is stored, and how you can request removal.',
    sections: [
      {
        heading: 'Data We Collect',
        paragraphs: ['We store only the minimum account information needed to run the application:'],
        items: [
          'Email address and chosen username (3 to 20 characters) submitted during sign up.',
          'Your password stored strictly as an argon2 salted hash (plain-text passwords are never saved or returned by the API).',
          'If you sign in with GitHub (OAuth 2.0), we request read:user and user:email scopes and receive your GitHub numeric user ID, GitHub username (used as your initial username or starting suggestion), and verified primary email address. We do not store your GitHub access token after sign-in finishes.',
          'If you enable two-factor authentication (2FA), we store your TOTP secret encrypted at rest (AES-256-GCM), the last accepted 30-second verification step to block code reuse, and HMAC-SHA256 hashes of your one-time recovery codes.',
          'Account creation timestamp, the look of your character and, as features are added, optional profile details, avatar uploads, and friend relationships.',
          'If you create an API key, its SHA-256 hash and creation date (the key itself is never saved).',
        ],
      },
      {
        heading: 'Why We Use Your Data',
        paragraphs: [
          'Your data is used only to authenticate your account, show your username in menus and above your in-game character, coordinate multiplayer rooms, and show your character to other players.',
          'We do not sell, rent, or share personal data with third-party advertisers, data brokers, or external analytics services.',
        ],
      },
      {
        heading: 'Cookies and Browser Storage',
        paragraphs: [
          'We use a strictly necessary session cookie named "session" to keep you signed in across page reloads. It stores a signed JWT valid for 7 days and is configured with HttpOnly and SameSite=Lax (plus Secure over HTTPS) so page scripts cannot read it.',
          'During GitHub sign-in and 2FA verification, we also use short-lived HttpOnly, SameSite=Lax cookies ("oauth_state" for CSRF protection, "oauth_pending" while you pick a username, and "pending_2fa" before the second factor is verified). They are cleared as soon as the step completes or expires.',
          'Your browser also remembers your language, your sound setting, the code of the game you are in and, if you play without an account, your character. These stay in the local storage of your browser and are used only to run the site.',
          'No advertising, marketing, or third-party tracking cookies are used.',
        ],
      },
      {
        heading: 'Data Retention',
        paragraphs: [
          'Account records remain in the PostgreSQL database for as long as your account is active, until you ask for deletion, or until a local/self-hosted instance database volume is reset.',
        ],
      },
      {
        heading: 'Deleting Your Data & Contact',
        paragraphs: [
          'This application is built as an educational 42 curriculum project. To request deletion of your account and stored data, open a request or contact the project team via github.com/0xmthan/ft_transcendence, or contact the operator of the self-hosted instance you are using.',
        ],
      },
    ],
  },
  terms: {
    intro:
      'By creating an account or playing Will Freeze Together, a 2D multiplayer web game, you agree to the rules below.',
    sections: [
      {
        heading: 'Who Can Use This Service',
        paragraphs: [
          'This site is a free, browser-based multiplayer campfire survival and duel game created by 42 students for educational and evaluation purposes. Players and evaluators accessing a running instance may use it in accordance with these terms.',
        ],
      },
      {
        heading: 'Account Rules',
        paragraphs: ['When creating and using an account on this service:'],
        items: [
          'Provide a valid email address and a unique username that does not impersonate another person.',
          'Keep your password confidential; you are responsible for actions taken under your account.',
          'Do not attempt to access another user account, bypass authentication, or tamper with session cookies.',
        ],
      },
      {
        heading: 'Acceptable Conduct in Multiplayer',
        paragraphs: ['To keep cooperative and competitive matches fair for everyone, you must not:'],
        items: [
          'Use cheats, bots, scripts, or exploit server/game mechanics to gain an unfair advantage.',
          'Intentionally disrupt gameplay, sabotage matches, or send abusive or harmful content through usernames or profile fields.',
          'Attempt denial-of-service attacks, automated scraping, or unauthorized probing of backend endpoints.',
        ],
      },
      {
        heading: 'No Warranty ("As Is")',
        paragraphs: [
          'This software is a student project provided "as is" and "as available" without any warranty of uninterrupted uptime, error-free operation, or permanent data preservation. Accounts or match data on test and demo instances may be reset at any time.',
        ],
      },
      {
        heading: 'Changes to These Terms',
        paragraphs: [
          'These terms may be updated as new features and modules are added to the project. The "Last updated" date at the top of this page reflects the latest version, and continuing to use the site means you accept the updated terms.',
        ],
      },
    ],
  },
};
