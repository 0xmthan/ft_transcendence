import type { LegalDocuments } from '../legalContent.ts';

export const de: LegalDocuments = {
  privacy: {
    intro:
      'Diese Datenschutzerklärung erläutert, welche Daten Will Freeze Together, ein 2D-Mehrspieler-Webspiel rund um ein Lagerfeuer, erhebt, warum sie gespeichert werden und wie Sie ihre Löschung beantragen können.',
    sections: [
      {
        heading: 'Daten, die wir erheben',
        paragraphs: ['Wir speichern nur die Kontodaten, die für den Betrieb der Anwendung unbedingt nötig sind:'],
        items: [
          'Die bei der Registrierung angegebene E-Mail-Adresse und den gewählten Benutzernamen (3 bis 20 Zeichen).',
          'Ihr Passwort, ausschließlich als gesalzener argon2-Hash (das Passwort im Klartext wird niemals gespeichert oder von der API zurückgegeben).',
          'Wenn Sie sich mit GitHub (OAuth 2.0) anmelden, fordern wir die Berechtigungen read:user und user:email an und erhalten Ihre numerische GitHub-Konto-ID, Ihren GitHub-Benutzernamen (als ersten Benutzernamen oder Vorschlag) sowie Ihre bestätigte primäre E-Mail-Adresse. Ihr GitHub-Zugriffstoken wird nach Abschluss der Anmeldung nicht gespeichert.',
          'Wenn Sie die Zwei-Faktor-Authentifizierung (2FA) aktivieren, speichern wir Ihr TOTP-Geheimnis verschlüsselt (AES-256-GCM), den zuletzt akzeptierten 30-Sekunden-Schritt gegen Code-Wiederverwendung sowie HMAC-SHA256-Hashes Ihrer Einmal-Wiederherstellungscodes.',
          'Den Zeitpunkt der Kontoerstellung, das Aussehen Ihres Charakters und, sobald Funktionen hinzukommen, freiwillige Profilangaben, hochgeladene Avatare und Freundschaften.',
          'Wenn Sie einen API-Schlüssel erstellen, dessen SHA-256-Hash und Erstellungsdatum (der Schlüssel selbst wird niemals gespeichert).',
        ],
      },
      {
        heading: 'Warum wir Ihre Daten verwenden',
        paragraphs: [
          'Ihre Daten werden nur verwendet, um Ihr Konto zu authentifizieren, Ihren Benutzernamen in Menüs und über Ihrer Spielfigur anzuzeigen, Mehrspielerräume zu koordinieren und Ihren Charakter anderen Spielern zu zeigen.',
          'Wir verkaufen, vermieten oder teilen keine personenbezogenen Daten mit Werbetreibenden, Datenhändlern oder externen Analysediensten.',
        ],
      },
      {
        heading: 'Cookies und Browserspeicher',
        paragraphs: [
          'Wir verwenden ein unbedingt erforderliches Sitzungscookie namens „session“, damit Sie beim Neuladen der Seite angemeldet bleiben. Es enthält ein signiertes, 7 Tage gültiges JWT und ist mit HttpOnly und SameSite=Lax (sowie Secure über HTTPS) konfiguriert, sodass Skripte auf der Seite es nicht lesen können.',
          'Während der GitHub-Anmeldung und der 2FA-Prüfung nutzen wir zusätzlich kurzlebige HttpOnly-, SameSite=Lax-Cookies („oauth_state“ zum CSRF-Schutz, „oauth_pending“ während der Wahl eines Benutzernamens und „pending_2fa“ bis zur Bestätigung des zweiten Faktors). Sie werden sofort gelöscht, sobald der Schritt abgeschlossen oder abgelaufen ist.',
          'Ihr Browser merkt sich außerdem Ihre Sprache, Ihre Toneinstellung, den Code des laufenden Spiels und, wenn Sie ohne Konto spielen, Ihren Charakter. Diese Angaben bleiben im lokalen Speicher Ihres Browsers und dienen nur dem Betrieb der Website.',
          'Es werden keine Werbe-, Marketing- oder Tracking-Cookies von Dritten verwendet.',
        ],
      },
      {
        heading: 'Speicherdauer',
        paragraphs: [
          'Kontodaten verbleiben in der PostgreSQL-Datenbank, solange Ihr Konto aktiv ist, bis Sie die Löschung verlangen oder bis das Datenbank-Volume einer lokalen/selbst gehosteten Instanz zurückgesetzt wird.',
        ],
      },
      {
        heading: 'Löschung Ihrer Daten und Kontakt',
        paragraphs: [
          'Diese Anwendung ist ein Lernprojekt im Rahmen des Lehrplans von 42. Um die Löschung Ihres Kontos und der gespeicherten Daten zu beantragen, eröffnen Sie eine Anfrage oder kontaktieren Sie das Projektteam über github.com/0xmthan/ft_transcendence, oder wenden Sie sich an den Betreiber der von Ihnen genutzten selbst gehosteten Instanz.',
        ],
      },
    ],
  },
  terms: {
    intro:
      'Wenn Sie ein Konto erstellen oder Will Freeze Together, ein 2D-Mehrspieler-Webspiel, spielen, stimmen Sie den folgenden Regeln zu.',
    sections: [
      {
        heading: 'Wer diesen Dienst nutzen darf',
        paragraphs: [
          'Diese Website ist ein kostenloses, browserbasiertes Mehrspielerspiel mit Überlebens- und Duellmodus rund um ein Lagerfeuer, das von Studierenden der 42 zu Lern- und Bewertungszwecken entwickelt wurde. Spieler und Prüfer mit Zugang zu einer laufenden Instanz dürfen sie gemäß diesen Bedingungen nutzen.',
        ],
      },
      {
        heading: 'Regeln für Konten',
        paragraphs: ['Wenn Sie bei diesem Dienst ein Konto erstellen und nutzen:'],
        items: [
          'Geben Sie eine gültige E-Mail-Adresse und einen eindeutigen Benutzernamen an, mit dem Sie sich nicht als eine andere Person ausgeben.',
          'Halten Sie Ihr Passwort geheim; Sie sind für alle Handlungen verantwortlich, die über Ihr Konto erfolgen.',
          'Versuchen Sie nicht, auf das Konto anderer zuzugreifen, die Authentifizierung zu umgehen oder Sitzungscookies zu manipulieren.',
        ],
      },
      {
        heading: 'Zulässiges Verhalten im Mehrspielermodus',
        paragraphs: ['Damit kooperative und kompetitive Spiele für alle fair bleiben, ist es nicht erlaubt:'],
        items: [
          'Cheats, Bots oder Skripte zu verwenden oder Server- bzw. Spielmechaniken auszunutzen, um sich einen unfairen Vorteil zu verschaffen.',
          'Das Spiel absichtlich zu stören, Spiele zu sabotieren oder über Benutzernamen oder Profilfelder beleidigende oder schädliche Inhalte zu verbreiten.',
          'Denial-of-Service-Angriffe, automatisiertes Auslesen von Daten oder unbefugtes Ausforschen der Server-Endpunkte zu versuchen.',
        ],
      },
      {
        heading: 'Keine Gewährleistung („wie besehen“)',
        paragraphs: [
          'Diese Software ist ein Studierendenprojekt und wird „wie besehen“ und „wie verfügbar“ bereitgestellt, ohne jegliche Gewährleistung für ununterbrochene Verfügbarkeit, fehlerfreien Betrieb oder dauerhafte Datenerhaltung. Konten oder Spieldaten auf Test- und Demo-Instanzen können jederzeit zurückgesetzt werden.',
        ],
      },
      {
        heading: 'Änderungen dieser Bedingungen',
        paragraphs: [
          'Diese Bedingungen können aktualisiert werden, wenn dem Projekt neue Funktionen und Module hinzugefügt werden. Das Datum „Zuletzt aktualisiert“ oben auf dieser Seite zeigt die neueste Fassung; wenn Sie die Website weiter nutzen, akzeptieren Sie die aktualisierten Bedingungen.',
        ],
      },
    ],
  },
};
