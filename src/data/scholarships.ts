export interface ScholarshipItem {
  id: string;
  name: string;
  hostCountry: string;
  eligibleCountries: string[]; // ['Pakistan', 'Global', etc.]
  fundingType: '100% Fully Funded' | 'Tuition + Stipend' | 'Partial Grant';
  studyLevel: 'Undergraduate' | 'Masters' | 'PhD' | 'Exchange';
  field: string;
  eligibilitySnapshot: string;
  timeline: string;
  requiredDocuments: string[];
  officialUrl: string;
  description: string;
}

export const SCHOLARSHIPS_DATABASE: ScholarshipItem[] = [
  {
    id: 'chevening-uk',
    name: 'Chevening Scholarships (UK)',
    hostCountry: 'United Kingdom',
    eligibleCountries: ['Pakistan', 'Global', 'United Kingdom', 'United States', 'Germany', 'Canada', 'Australia', 'United Arab Emirates'],
    fundingType: '100% Fully Funded',
    studyLevel: 'Masters',
    field: 'All Fields',
    eligibilitySnapshot: 'Undergraduate degree, 2+ years work experience, leadership potential.',
    timeline: 'Opens annually August–November',
    requiredDocuments: ['Valid Passport', 'University Transcripts & Degree', '2 Reference Letters', 'Unconditional UK University Offer'],
    officialUrl: 'https://www.chevening.org',
    description: 'The UK governments global scholarship program funded by the Foreign, Commonwealth and Development Office.',
  },
  {
    id: 'fulbright-usa',
    name: 'Fulbright Program (USA)',
    hostCountry: 'United States',
    eligibleCountries: ['Pakistan', 'Global', 'United Kingdom', 'Germany', 'Canada', 'Australia', 'United Arab Emirates'],
    fundingType: '100% Fully Funded',
    studyLevel: 'Masters',
    field: 'All Fields',
    eligibilitySnapshot: 'Strong academic record, 16 years education for Masters, GRE/TOEFL required.',
    timeline: 'Opens annually February–May',
    requiredDocuments: ['GRE Score Report', 'TOEFL Score Report', 'Transcripts & Degree', '3 Reference Letters', 'Statement of Purpose'],
    officialUrl: 'https://foreign.fulbrightonline.org',
    description: 'Fully funded scholarship for international students to study for a Master’s or Ph.D. degree in the United States.',
  },
  {
    id: 'daad-germany',
    name: 'DAAD EPOS Scholarships (Germany)',
    hostCountry: 'Germany',
    eligibleCountries: ['Pakistan', 'Global', 'United Kingdom', 'United States', 'Canada', 'Australia', 'United Arab Emirates'],
    fundingType: 'Tuition + Stipend',
    studyLevel: 'Masters',
    field: 'Engineering / Business / Development',
    eligibilitySnapshot: 'Bachelor degree (2+ years professional experience), English/German proficiency.',
    timeline: 'Varies by university (June–October)',
    requiredDocuments: ['DAAD Application Form', 'CV & Motivation Letter', 'University Degree & Transcripts', 'Proof of Work Experience'],
    officialUrl: 'https://www.daad.de',
    description: 'German Academic Exchange Service scholarships for development-related postgraduate courses.',
  },
  {
    id: 'vanier-canada',
    name: 'Vanier Canada Graduate Scholarships',
    hostCountry: 'Canada',
    eligibleCountries: ['Pakistan', 'Global', 'United Kingdom', 'United States', 'Germany', 'Australia', 'United Arab Emirates'],
    fundingType: '100% Fully Funded',
    studyLevel: 'PhD',
    field: 'Health / Natural Sciences / Social Sciences',
    eligibilitySnapshot: 'First-class academic standing in graduate studies, high research potential.',
    timeline: 'Opens annually July–November',
    requiredDocuments: ['Nomination by Canadian Institution', 'Research Proposal', 'Leadership Statement', 'Transcripts'],
    officialUrl: 'https://www.vanier.gc.ca',
    description: 'Attracts and retains world-class doctoral students by supporting leaders in academia.',
  },
  {
    id: 'australia-awards',
    name: 'Australia Awards Scholarships',
    hostCountry: 'Australia',
    eligibleCountries: ['Pakistan', 'Global', 'United Kingdom', 'United States', 'Germany', 'Canada', 'United Arab Emirates'],
    fundingType: '100% Fully Funded',
    studyLevel: 'Masters',
    field: 'Agriculture / Water / Public Policy',
    eligibilitySnapshot: 'Minimum work experience requirement, commitment to return home after study.',
    timeline: 'Opens annually February–April',
    requiredDocuments: ['Online Application', 'Academic Transcripts', 'English Test (IELTS/PTE)', 'Employer Reference'],
    officialUrl: 'https://www.dfat.gov.au',
    description: 'Long-term development assistance awards funded by the Australian Government.',
  },
  {
    id: 'hec-indigenous-pak',
    name: 'HEC Need-Based & Indigenous Scholarships',
    hostCountry: 'Pakistan',
    eligibleCountries: ['Pakistan'],
    fundingType: 'Tuition + Stipend',
    studyLevel: 'Undergraduate',
    field: 'All Fields',
    eligibilitySnapshot: 'Enrolled in partner Pakistani universities, demonstrated financial need.',
    timeline: 'Open Fall & Spring Semesters',
    requiredDocuments: ['Income Certificate / Salary Slip of Parent/Guardian', 'Utility Bills', 'University Enrollment Proof'],
    officialUrl: 'https://www.hec.gov.pk',
    description: 'Higher Education Commission Pakistan financial support for talented students with financial constraints.',
  },
  {
    id: 'peef-pakistan',
    name: 'Punjab Educational Endowment Fund (PEEF)',
    hostCountry: 'Pakistan',
    eligibleCountries: ['Pakistan'],
    fundingType: '100% Fully Funded',
    studyLevel: 'Undergraduate',
    field: 'All Fields',
    eligibilitySnapshot: 'Punjab domicile, academic excellence, monthly income threshold.',
    timeline: 'Opens annually October–December',
    requiredDocuments: ['PEEF Application Form', 'Matric/Intermediate Result Card', 'Domicile Certificate', 'Income Affidavit'],
    officialUrl: 'https://peef.org.pk',
    description: 'Provides financial assistance to talented and deserving students for pursuing higher education.',
  },
  {
    id: 'erasmus-mundus',
    name: 'Erasmus Mundus Joint Masters (Europe)',
    hostCountry: 'European Union',
    eligibleCountries: ['Pakistan', 'Global', 'United Kingdom', 'United States', 'Germany', 'Canada', 'Australia', 'United Arab Emirates'],
    fundingType: '100% Fully Funded',
    studyLevel: 'Masters',
    field: 'All Fields (Multi-University)',
    eligibilitySnapshot: 'Bachelor degree in relevant field, excellent academic grades.',
    timeline: 'Opens annually October–February',
    requiredDocuments: ['CV in Europass format', 'Motivation Letters', 'English Proficiency', 'Degree Transcripts'],
    officialUrl: 'https://www.eacea.ec.europa.eu',
    description: 'Prestigious, integrated international study program managed by European universities.',
  },
];
