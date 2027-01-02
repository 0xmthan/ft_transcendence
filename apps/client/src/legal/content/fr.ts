import type { LegalDocuments } from '../legalContent.ts';

export const fr: LegalDocuments = {
  privacy: {
    intro:
      'Cette politique de confidentialité explique quelles données Will Freeze Together, un jeu web multijoueur 2D autour d’un feu de camp, collecte, pourquoi elles sont conservées et comment vous pouvez demander leur suppression.',
    sections: [
      {
        heading: 'Données que nous collectons',
        paragraphs: [
          'Nous ne conservons que les informations de compte strictement nécessaires au fonctionnement de l’application :',
        ],
        items: [
          'L’adresse e-mail et le nom d’utilisateur choisi (3 à 20 caractères) fournis lors de l’inscription.',
          'Votre mot de passe, conservé uniquement sous forme de hachage argon2 salé (le mot de passe en clair n’est jamais enregistré ni renvoyé par l’API).',
          'Si vous vous connectez avec GitHub (OAuth 2.0), nous demandons les portées read:user et user:email et recevons votre identifiant numérique GitHub, votre nom d’utilisateur GitHub (utilisé comme nom initial ou suggestion) et votre adresse e-mail principale vérifiée. Nous ne conservons pas votre jeton d’accès GitHub une fois la connexion terminée.',
          'Si vous activez l’authentification à deux facteurs (2FA), nous conservons votre secret TOTP chiffré au repos (AES-256-GCM), le dernier intervalle de 30 secondes accepté pour empêcher la réutilisation d’un code et les empreintes HMAC-SHA256 de vos codes de récupération à usage unique.',
          'La date de création du compte, l’apparence de votre personnage et, au fur et à mesure de l’ajout de fonctionnalités, des détails de profil facultatifs, des avatars envoyés et des relations d’amitié.',
          'Si vous créez une clé API, son empreinte SHA-256 et sa date de création (la clé elle-même n’est jamais enregistrée).',
        ],
      },
      {
        heading: 'Pourquoi nous utilisons vos données',
        paragraphs: [
          'Vos données servent uniquement à authentifier votre compte, à afficher votre nom d’utilisateur dans les menus et au-dessus de votre personnage en jeu, à coordonner les salons multijoueurs et à montrer votre personnage aux autres joueurs.',
          'Nous ne vendons, ne louons et ne partageons aucune donnée personnelle avec des annonceurs tiers, des courtiers en données ou des services d’analyse externes.',
        ],
      },
      {
        heading: 'Cookies et stockage du navigateur',
        paragraphs: [
          'Nous utilisons un cookie de session strictement nécessaire, nommé « session », pour que vous restiez connecté lorsque la page est rechargée. Il contient un JWT signé valable 7 jours et est configuré avec HttpOnly et SameSite=Lax (ainsi que Secure en HTTPS) afin que les scripts de la page ne puissent pas le lire.',
          'Lors de la connexion GitHub et de la vérification 2FA, nous utilisons également des cookies temporaires HttpOnly et SameSite=Lax (« oauth_state » pour la protection CSRF, « oauth_pending » pendant le choix du nom d’utilisateur et « pending_2fa » avant la validation du second facteur). Ils sont supprimés dès que l’étape est terminée ou expirée.',
          'Votre navigateur mémorise aussi votre langue, votre réglage du son, le code de la partie en cours et, si vous jouez sans compte, votre personnage. Ces informations restent dans le stockage local de votre navigateur et servent uniquement au fonctionnement du site.',
          'Aucun cookie publicitaire, marketing ou de suivi tiers n’est utilisé.',
        ],
      },
      {
        heading: 'Conservation des données',
        paragraphs: [
          'Les données de compte restent dans la base de données PostgreSQL tant que votre compte est actif, jusqu’à ce que vous demandiez leur suppression ou jusqu’à la réinitialisation du volume de base de données d’une instance locale ou auto-hébergée.',
        ],
      },
      {
        heading: 'Suppression de vos données et contact',
        paragraphs: [
          'Cette application est un projet éducatif réalisé dans le cadre du cursus de 42. Pour demander la suppression de votre compte et des données conservées, ouvrez une demande ou contactez l’équipe du projet via github.com/0xmthan/ft_transcendence, ou contactez l’exploitant de l’instance auto-hébergée que vous utilisez.',
        ],
      },
    ],
  },
  terms: {
    intro:
      'En créant un compte ou en jouant à Will Freeze Together, un jeu web multijoueur 2D, vous acceptez les règles ci-dessous.',
    sections: [
      {
        heading: 'Qui peut utiliser ce service',
        paragraphs: [
          'Ce site est un jeu gratuit de survie et de duel multijoueur autour d’un feu de camp, jouable dans le navigateur et créé par des étudiants de 42 à des fins pédagogiques et d’évaluation. Les joueurs et les évaluateurs qui accèdent à une instance en service peuvent l’utiliser conformément aux présentes conditions.',
        ],
      },
      {
        heading: 'Règles relatives au compte',
        paragraphs: ['Lorsque vous créez et utilisez un compte sur ce service :'],
        items: [
          'Fournissez une adresse e-mail valide et un nom d’utilisateur unique qui n’usurpe pas l’identité d’une autre personne.',
          'Gardez votre mot de passe confidentiel ; vous êtes responsable des actions effectuées depuis votre compte.',
          'N’essayez pas d’accéder au compte d’un autre utilisateur, de contourner l’authentification ou d’altérer les cookies de session.',
        ],
      },
      {
        heading: 'Conduite acceptable en multijoueur',
        paragraphs: [
          'Pour que les matchs coopératifs et compétitifs restent équitables pour tous, vous ne devez pas :',
        ],
        items: [
          'Utiliser des logiciels de triche, des bots ou des scripts, ni exploiter les mécanismes du serveur ou du jeu pour obtenir un avantage déloyal.',
          'Perturber volontairement le jeu, saboter des matchs ou diffuser des contenus injurieux ou nuisibles par le biais des noms d’utilisateur ou des champs de profil.',
          'Tenter des attaques par déni de service, une extraction automatisée de données ou un sondage non autorisé des points d’accès du serveur.',
        ],
      },
      {
        heading: 'Absence de garantie (« en l’état »)',
        paragraphs: [
          'Ce logiciel est un projet étudiant fourni « en l’état » et « selon disponibilité », sans aucune garantie de disponibilité ininterrompue, de fonctionnement sans erreur ou de conservation permanente des données. Les comptes ou les données de match des instances de test et de démonstration peuvent être réinitialisés à tout moment.',
        ],
      },
      {
        heading: 'Modification des présentes conditions',
        paragraphs: [
          'Ces conditions peuvent être mises à jour à mesure que de nouvelles fonctionnalités et de nouveaux modules sont ajoutés au projet. La date de « Dernière mise à jour » en haut de cette page indique la version la plus récente ; en continuant à utiliser le site, vous acceptez les conditions mises à jour.',
        ],
      },
    ],
  },
};
