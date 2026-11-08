/**
 * What to do when something goes wrong, written for Indian travellers. Fixed
 * text, not generated: these are the steps that matter in a bad moment, and
 * they must be right. Links go only to official services.
 */

import { MEA_MISSIONS_LIST, MEA_MISSION_PAGES } from './mea-missions';

export interface HelpLink {
  label: string;
  url: string;
}

export interface Guide {
  id: 'medical' | 'documents' | 'theft' | 'disaster' | 'lost_contact';
  title: string;
  steps: string[];
  links?: HelpLink[];
}

export const OFFICIAL_LINKS = {
  madad: {
    label: 'MADAD: consular help for Indians abroad (MEA)',
    url: 'https://madad.gov.in',
  },
  missions: {
    label: 'Find the Indian embassy or consulate (MEA)',
    url: MEA_MISSIONS_LIST,
  },
  passportAbroad: {
    label: 'Passport Seva (also for applying at embassies abroad)',
    url: 'https://www.passportindia.gov.in',
  },
  digilocker: {
    label: 'DigiLocker: your Aadhaar, licence and other documents',
    url: 'https://www.digilocker.gov.in',
  },
} satisfies Record<string, HelpLink>;

/** Neighbours where Indians travel without a passport. */
const NO_PASSPORT_NEEDED = new Set(['NP', 'BT']);

/** The MEA page for the embassy and consulates in `country`, else the list. */
export function missionLink(
  country: string | null,
  name?: string | null,
): HelpLink {
  const page = country ? MEA_MISSION_PAGES[country.toUpperCase()] : undefined;

  return page
    ? {
        label: `Indian embassy and consulates${name ? ` in ${name}` : ''}: address and emergency helpline (MEA)`,
        url: page,
      }
    : OFFICIAL_LINKS.missions;
}

export function guidesFor(
  country: string | null,
  countryName?: string | null,
): Guide[] {
  const abroad = country !== null && country !== 'IN';
  const passport = abroad && !NO_PASSPORT_NEEDED.has(country);
  const mission = missionLink(country, countryName);

  return [
    {
      id: 'medical',
      title: 'Someone is hurt or unwell',
      steps: [
        "Call the ambulance number above. Say where you are: the stay's name and a landmark.",
        "Go to the nearest hospital listed here if it's quicker than waiting.",
        abroad
          ? "Call your travel insurer's helpline early: many hospitals abroad want a guarantee of payment before treating."
          : 'Keep your Aadhaar and any health insurance card with you; ask the hospital about cashless treatment.',
        'Tell someone at home where you are going. Your share link shows them your plan.',
      ],
    },
    {
      id: 'documents',
      title: passport ? 'Passport lost or stolen' : 'ID or documents lost',
      steps: passport
        ? [
            'Report it at the nearest police station and get a copy of the report.',
            'Contact the Indian embassy or consulate: they issue an Emergency Certificate to fly home, or a new passport.',
            'Apply through the embassy (Passport Seva), with the police report, a photo and a copy of your passport if you have one.',
            'Keep photos of your passport and visa on your phone and in your email, before you travel.',
          ]
        : [
            'Report it at the nearest police station; many states also take lost-document reports online.',
            'Your Aadhaar, driving licence and other documents can be shown from DigiLocker.',
            abroad
              ? 'Nepal and Bhutan accept an Indian voter ID or passport: carry the original.'
              : 'Hotels must see a photo ID at check-in: a DigiLocker copy is usually accepted.',
          ],
      links: passport
        ? [mission, OFFICIAL_LINKS.passportAbroad, OFFICIAL_LINKS.madad]
        : [OFFICIAL_LINKS.digilocker],
    },
    {
      id: 'theft',
      title: 'Phone, wallet or bag stolen',
      steps: [
        "Block your cards and UPI at once from your bank's app or helpline.",
        'Report it to the police and keep the report: insurers and banks ask for it.',
        "Block your SIM with your mobile operator so OTPs can't be misused.",
        abroad
          ? 'If you are stuck without money or papers, the Indian embassy can help: register your case on MADAD.'
          : 'Ask your stay to help you reach family; most will let you use their phone.',
      ],
      ...(abroad && { links: [OFFICIAL_LINKS.madad] }),
    },
    {
      id: 'disaster',
      title: 'Bad weather, landslide or a natural disaster',
      steps: [
        "Follow what the local police and your stay say; don't set out on closed roads.",
        'Keep your phone charged and some cash on you.',
        'Let family know you are safe, even with a short message.',
        abroad
          ? "Indian embassies post advisories in emergencies: check the embassy's website and social media."
          : 'In the hills, keep a spare day in your plans: roads often reopen within a day.',
      ],
    },
    {
      id: 'lost_contact',
      title: "You can't reach someone in your group",
      steps: [
        'Agree on a meeting point at the start of each day, and the stay as a fallback.',
        'Call and message, then wait a short while at the last place you saw them.',
        "If you still can't find them, go to the nearest police station.",
        abroad
          ? 'Abroad, also tell the Indian embassy: they work with the local police.'
          : 'The tourist helpline (1363) can help you reach the right local authority.',
      ],
      ...(abroad && { links: [mission] }),
    },
  ];
}
