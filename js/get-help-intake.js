(function () {
  'use strict';

  var INTENTS = {
    'under-65': {
      label: 'Individual and Family Coverage',
      optionLabel: 'Health coverage for me or my family',
      content: 'get_help_under_65',
      subject: 'New Lead: Individual and Family Coverage Review',
      line: 'Individual and Family Coverage',
      intro: 'Review individual and family options based on your current coverage, coverage end date, household information, doctors, and prescriptions.',
      optional: ['who', 'coverage_end', 'employer_coverage', 'providers', 'prescriptions', 'household_size', 'income', 'referral', 'notes']
    },
    'aca': {
      label: 'ACA / Marketplace',
      content: 'get_help_aca',
      subject: 'New Lead: ACA Marketplace Help',
      line: 'ACA',
      intro: 'Get ACA Marketplace guidance based on your coverage status, household size, income estimate, doctors, and next steps.',
      optional: ['who', 'coverage_end', 'providers', 'prescriptions', 'household_size', 'income', 'referral', 'notes']
    },
    'medicare': {
      label: 'Medicare',
      optionLabel: 'I need Medicare help',
      content: 'get_help_medicare',
      subject: 'New Lead: Medicare Review',
      line: 'Medicare',
      intro: 'Start with your Medicare situation and general question. Do not enter medication names, medical details, policy numbers, Medicare numbers, or Social Security numbers on this form.',
      optional: ['medicare_timing', 'primary_concern', 'referral', 'notes']
    },
    'lost-coverage': {
      label: 'Losing coverage / COBRA',
      optionLabel: 'I am losing or changing coverage',
      content: 'get_help_lost_coverage',
      subject: 'New Lead: Losing Coverage or COBRA Review',
      line: 'ACA',
      intro: 'Review when your coverage ends, your COBRA status, and possible Special Enrollment Period next steps.',
      optional: ['coverage_end', 'cobra_status', 'cobra_premium', 'household_size', 'income', 'providers', 'prescriptions', 'notes']
    },
    'turning-26': {
      label: 'Turning 26',
      content: 'get_help_turning_26',
      subject: 'New Lead: Turning 26 Coverage Review',
      line: 'ACA',
      intro: 'Review when your current coverage ends, employer coverage, student status, ZIP code, income, and household questions without tax advice.',
      optional: ['coverage_end', 'employer_coverage', 'student_status', 'tax_dependency', 'household_size', 'income', 'notes']
    },
    'self-employed': {
      label: 'Self-employed coverage',
      content: 'get_help_self_employed',
      subject: 'New Lead: Self-Employed Coverage Review',
      line: 'ACA',
      intro: 'Compare health coverage options for business owners, contractors, freelancers, and gig workers.',
      optional: ['business_type', 'household_size', 'income', 'providers', 'prescriptions', 'notes']
    },
    'retiring-before-65': {
      label: 'Retiring before 65',
      content: 'get_help_retiring_before_65',
      subject: 'New Lead: Retiring Before 65 Coverage Review',
      line: 'ACA',
      intro: 'Review the transition from employer coverage before Medicare eligibility based on your coverage end date, household information, doctors, prescriptions, and expected costs.',
      optional: ['coverage_end', 'employer_coverage', 'household_size', 'income', 'providers', 'prescriptions', 'notes']
    },
    'coverage-gap': {
      label: 'Short-term or coverage gap',
      content: 'get_help_coverage_gap',
      subject: 'New Lead: Coverage Gap Review',
      line: 'Coverage gap',
      intro: 'Compare short-term, ACA, and supplemental options for a temporary coverage gap.',
      optional: ['coverage_end', 'primary_concern', 'providers', 'prescriptions', 'notes']
    },
    'supplemental': {
      label: 'Supplemental coverage',
      content: 'get_help_supplemental',
      subject: 'New Lead: Supplemental Coverage Review',
      line: 'Supplemental',
      intro: 'Review supplemental coverage questions alongside your major-medical situation.',
      optional: ['current_plan', 'primary_concern', 'notes']
    },
    'dental-vision': {
      label: 'Dental and vision',
      optionLabel: 'I need dental or vision coverage',
      content: 'get_help_dental_vision',
      subject: 'New Lead: Dental and Vision Review',
      line: 'Dental and vision',
      intro: 'Review dental and vision options based on when coverage is needed, ZIP code, and current coverage.',
      optional: ['primary_concern', 'notes']
    },
    'current-client-review': {
      label: 'Current-client plan review',
      optionLabel: 'I already have coverage and need help',
      content: 'get_help_current_client_review',
      subject: 'Current Client Request: Annual Plan Review',
      line: 'Existing client',
      intro: 'Send a service-first review request for renewal, plan-use, household, doctor, prescription, billing, or ID-card issues.',
      optional: ['current_plan', 'coverage_type', 'review_reason', 'providers', 'prescriptions', 'household_changes', 'income_changes', 'upcoming_procedures', 'billing_issue', 'keep_current', 'notes']
    },
    'provider-check': {
      label: 'Provider or prescription check',
      content: 'get_help_provider_check',
      subject: 'New Lead: Provider or Prescription Check',
      line: 'Provider review',
      intro: 'Request a callback to review doctors or prescriptions on official directories. Do not enter provider names, medication names, policy numbers, or Medicare IDs in this form.',
      optional: ['current_plan', 'coverage_type', 'plan_year', 'notes']
    },
    'prescription-check': {
      label: 'Prescription check',
      content: 'get_help_prescription_check',
      subject: 'New Lead: Prescription Coverage Check',
      line: 'Prescription review',
      intro: 'Request a prescription-focused review without sending medication details to advertising platforms.',
      optional: ['current_plan', 'coverage_type', 'plan_year', 'notes']
    },
    'employer-referral': {
      label: 'Employer or referral partner',
      content: 'get_help_employer_referral',
      subject: 'Professional Referral: Employee Coverage Transition',
      line: 'Employer referral',
      intro: 'Coordinate privacy-conscious coverage help for employees losing employer-sponsored coverage.',
      optional: ['organization', 'contact_person', 'affected_count', 'coverage_end', 'coordination_method', 'handoff_instructions', 'notes']
    },
    'post-enrollment-review': {
      label: 'Post-enrollment service',
      content: 'get_help_post_enrollment_review',
      subject: 'Client Service Request: Post-Enrollment Review',
      line: 'Existing client',
      intro: 'Ask for help with ID cards, first premium, effective dates, provider confirmation, prescription issues, Marketplace documents, or plan-use questions.',
      optional: ['current_plan', 'service_reason', 'effective_date', 'billing_issue', 'providers', 'prescriptions', 'notes']
    },
    'not-sure': {
      label: 'Not sure',
      optionLabel: 'I am not sure yet',
      content: 'get_help_default',
      subject: 'New Lead: Get Help Request',
      line: 'General',
      intro: 'Start with the coverage change, deadline, or plan question you need to address.',
      optional: ['who', 'primary_concern', 'referral', 'notes']
    }
  };

  var DEFAULT_INTENT = 'not-sure';
  var INTENT_OPTIONS = ['under-65', 'lost-coverage', 'medicare', 'dental-vision', 'current-client-review', 'not-sure'];
  var HEALTHSHERPA_INTENTS = {
    'under-65': true,
    aca: true,
    'self-employed': true,
    'turning-26': true,
    'retiring-before-65': true
  };
  var MEDICARE_CONTENT_CLUSTER = 'lakeland_medicare_broker';
  var MEDICARE_SOURCE_REGISTRY = {
    medicare: {
      page_role: 'hub',
      cta_keys: {
        start_review_hero: true,
        request_review_process: true,
        start_review_final: true,
        csnp_section: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    coverage_center: {
      page_role: 'hub',
      cta_keys: {
        plan_review_medicare_lane: true
      }
    },
    learning: {
      page_role: 'education',
      cta_keys: {
        request_review_medicare: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    aep_2026_polk_county_checklist: {
      page_role: 'education',
      cta_keys: {
        request_review_final: true,
        star_ratings_faq: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_supplement_cost_lakeland: {
      page_role: 'education',
      cta_keys: {
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    city_of_lakeland_retiree_medicare_spouse_premium: {
      page_role: 'education',
      cta_keys: {
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_vs_aca_central_florida_age_65: {
      page_role: 'education',
      cta_keys: {
        request_review_nav: true,
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    turning_65_medicare_checklist_florida: {
      page_role: 'education',
      cta_keys: {
        request_review_nav: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    when_can_i_switch_medicare_plans_florida: {
      page_role: 'education',
      cta_keys: {
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_east_polk: {
      page_role: 'education',
      cta_keys: {
        request_review_nav: true,
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    moving_florida_medicare: {
      page_role: 'education',
      cta_keys: {
        request_move_review: true,
        request_related_review: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    working_past_65_medicare_lakeland_fl: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    retiring_and_medicare_lakeland_fl: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    best_medicare_broker_lakeland_fl: {
      page_role: 'selection',
      cta_keys: {
        request_review_hero: true,
        start_review_criteria: true,
        request_help_final: true,
        broker_help_nav: true,
        see_review_process: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_broker_lakeland_fl: {
      page_role: 'transaction',
      cta_keys: {
        request_review_hero: true,
        request_review_verification: true,
        request_review_final: true,
        selection_guide_nav: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    'medicare-2027-check': {
      page_role: 'campaign',
      cta_keys: {
        start_review_hero: true,
        request_review_hero: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_2027_check: {
      page_role: 'campaign',
      cta_keys: {
        start_review_hero: true,
        request_review_hero: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    orlando_health_watson_clinic_insurance_2026: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        provider_check_alert: true,
        provider_check_body: true,
        provider_check_bottom: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    orlando_health_watson_clinic_2027_plan: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    watson_clinic_humana_2027: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    baycare_medicare_advantage_plans_2027_polk: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    lakeland_regional_unitedhealthcare_2027: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    watson_clinic_insurance_network_help: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_plan_help_lakeland: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_advantage_lakeland_2026: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    orlando_health_polk_county_expansion_2026: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_part_b_giveback_polk_county: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_advantage_plan_ending_what_now: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_extra_help_savings_programs_polk_county: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_improvement_fund_90_rebate_florida: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medigap_plan_g_vs_plan_n: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    switch_to_medigap_plan_g_non_renewal: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_supplement_lakeland_fl: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    baycare_plus_medicare_2027: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    humana_medicare_2027: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    unitedhealthcare_medicare_2027: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_part_d_2400_cap_2027: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    snowbird_medicare_florida_multi_state_2027: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_part_d_2027_cap_drug_changes_polk_county: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    },
    medicare_part_d_lakeland_fl: {
      page_role: 'education',
      cta_keys: {
        request_review_hero: true,
        exceptions_aep: true,
        request_review_mid: true,
        request_review_final: true,
        menu_get_help: true,
        header_talk_to_david: true,
        footer_start_plan_review: true
      }
    }
  };
  var LICENSED_COVERAGE_STATES = {
    AL: true,
    AZ: true,
    FL: true,
    GA: true,
    IA: true,
    IN: true,
    KS: true,
    LA: true,
    MD: true,
    MI: true,
    MO: true,
    MS: true,
    NC: true,
    NE: true,
    NJ: true,
    OH: true,
    OK: true,
    SC: true,
    TN: true,
    TX: true,
    VA: true,
    WA: true,
    WV: true
  };
  var LICENSED_MEDICARE_STATES = {
    AL: true,
    AZ: true,
    FL: true,
    GA: true,
    IA: true,
    IN: true,
    KS: true,
    LA: true,
    MD: true,
    MI: true,
    MO: true,
    MS: true,
    NC: true,
    NE: true,
    NJ: true,
    OH: true,
    OK: true,
    SC: true,
    TN: true,
    TX: true,
    VA: true,
    WA: true,
    WV: true
  };
  var US_STATE_CODES = {
    AL: true,
    AK: true,
    AZ: true,
    AR: true,
    CA: true,
    CO: true,
    CT: true,
    DE: true,
    DC: true,
    FL: true,
    GA: true,
    HI: true,
    ID: true,
    IL: true,
    IN: true,
    IA: true,
    KS: true,
    KY: true,
    LA: true,
    ME: true,
    MD: true,
    MA: true,
    MI: true,
    MN: true,
    MS: true,
    MO: true,
    MT: true,
    NE: true,
    NV: true,
    NH: true,
    NJ: true,
    NM: true,
    NY: true,
    NC: true,
    ND: true,
    OH: true,
    OK: true,
    OR: true,
    PA: true,
    RI: true,
    SC: true,
    SD: true,
    TN: true,
    TX: true,
    UT: true,
    VT: true,
    VA: true,
    WA: true,
    WV: true,
    WI: true,
    WY: true
  };
  var STATE_SLUG_TO_CODE = {
    alabama: 'AL',
    arizona: 'AZ',
    georgia: 'GA',
    iowa: 'IA',
    indiana: 'IN',
    kansas: 'KS',
    louisiana: 'LA',
    maryland: 'MD',
    michigan: 'MI',
    missouri: 'MO',
    mississippi: 'MS',
    'north-carolina': 'NC',
    nebraska: 'NE',
    'new-jersey': 'NJ',
    ohio: 'OH',
    oklahoma: 'OK',
    'south-carolina': 'SC',
    tennessee: 'TN',
    texas: 'TX',
    virginia: 'VA',
    washington: 'WA',
    'west-virginia': 'WV'
  };

  var QUERY_ALIASES = {
    'individual-family': 'under-65',
    'under-65': 'under-65',
    'under65': 'under-65',
    'pre-medicare': 'under-65',
    'lost-coverage': 'lost-coverage',
    'losing-coverage': 'lost-coverage',
    'losing-medicaid': 'lost-coverage',
    'turning-26': 'turning-26',
    'self-employed': 'self-employed',
    'retiring-before-65': 'retiring-before-65',
    'early-retirement': 'retiring-before-65',
    'current-client-review': 'current-client-review',
    'provider-check': 'provider-check',
    'provider-prescription-check': 'provider-check',
    'prescription-check': 'prescription-check',
    'coverage-gap': 'coverage-gap',
    'supplemental': 'supplemental',
    'dental-vision': 'dental-vision',
    'dental': 'dental-vision',
    'vision': 'dental-vision',
    'employer-referral': 'employer-referral',
    'post-enrollment-review': 'post-enrollment-review',
    'local-answer': 'not-sure',
    'aca': 'aca',
    'medicare': 'medicare'
  };

  var OPTIONAL_FIELDS = {
    who: ['Who needs coverage?', 'text', 'Just me, spouse, children, family'],
    coverage_end: ['Coverage end date', 'date', ''],
    cobra_status: ['COBRA offer status', 'text', 'Offered, not offered, not sure'],
    cobra_premium: ['Estimated COBRA premium', 'text', 'Optional user-provided estimate'],
    providers: ['Doctors or facilities to keep', 'textarea', ''],
    prescriptions: ['Prescriptions to review', 'textarea', ''],
    primary_concern: ['Primary concern', 'text', 'Premium, deductible, network, coverage start, coverage gap'],
    household_size: ['Household size', 'number', ''],
    income: ['Estimated annual household income', 'text', 'For ACA-related inquiries only'],
    medicare_timing: ['Your Medicare situation', 'text', 'Turning 65, retiring, already enrolled, moving'],
    referral: ['Referral source', 'text', ''],
    current_plan: ['Current carrier or plan', 'text', ''],
    employer_coverage: ['Employer coverage availability', 'text', ''],
    student_status: ['Student status', 'text', ''],
    tax_dependency: ['Tax dependency question', 'text', 'Confirm tax-household questions with a tax professional'],
    business_type: ['Business type', 'text', 'Owner, contractor, freelancer, gig worker'],
    coverage_type: ['Coverage type', 'text', 'ACA, Medicare, group, short-term, supplemental'],
    review_reason: ['Review reason', 'text', 'Renewal, doctor change, Rx change, household change, billing, ID cards'],
    household_changes: ['Household changes', 'text', ''],
    income_changes: ['Income changes', 'text', ''],
    upcoming_procedures: ['Upcoming procedures', 'text', ''],
    billing_issue: ['Billing or ID-card issue', 'text', ''],
    keep_current: ['Plan preference', 'text', 'Keep my current plan unless a better fit is identified'],
    provider_name: ['Provider or facility name', 'text', ''],
    provider_location: ['Provider location if known', 'text', ''],
    prescription_name: ['Prescription name', 'text', ''],
    plan_year: ['Plan year', 'text', '2026, 2027, not sure'],
    organization: ['Employer or referring organization', 'text', ''],
    contact_person: ['Contact person', 'text', ''],
    affected_count: ['Approximate number of affected employees', 'number', ''],
    coordination_method: ['Preferred coordination method', 'text', ''],
    handoff_instructions: ['Optional employee resource or coordination notes', 'textarea', ''],
    service_reason: ['Service reason', 'text', 'ID card, first premium, effective date, provider, Rx, documents'],
    effective_date: ['Effective date', 'date', ''],
    notes: ['Additional notes', 'textarea', '']
  };

  function byId(id) { return document.getElementById(id); }

  function hasOwn(object, key) {
    return Boolean(object) && Object.prototype.hasOwnProperty.call(object, key);
  }

  function normalizeIntent(raw) {
    var key = String(raw || '').trim().toLowerCase();
    return hasOwn(QUERY_ALIASES, key) ? QUERY_ALIASES[key] : DEFAULT_INTENT;
  }

  function qsValue(qs, key) {
    var val = qs.get(key);
    return val ? String(val).slice(0, 120) : '';
  }

  function allowlistedCoverageState(raw) {
    var code = String(raw || '').trim().toUpperCase();
    return hasOwn(LICENSED_COVERAGE_STATES, code) ? code : '';
  }

  function normalizedUsStateCode(raw) {
    var code = String(raw || '').trim().toUpperCase();
    return hasOwn(US_STATE_CODES, code) ? code : '';
  }

  function coverageStateFromReferrer(referrerValue) {
    var raw = referrerValue == null ? document.referrer : referrerValue;
    if (!raw) return '';
    try {
      var referrer = new URL(raw, window.location.origin);
      if (referrer.origin !== window.location.origin) return '';
      var match = String(referrer.pathname || '').match(/^\/health-insurance-([a-z-]+)\/?$/i);
      if (!match) return '';
      return allowlistedCoverageState(STATE_SLUG_TO_CODE[String(match[1] || '').toLowerCase()] || '');
    } catch (e) {
      return '';
    }
  }

  function resolveCoverageState(qs, referrerValue) {
    var fromQuery = normalizedUsStateCode(qs && qs.get ? qs.get('state') : '');
    if (fromQuery) return fromQuery;
    return coverageStateFromReferrer(referrerValue);
  }

  function updateZipHelp(state) {
    var help = byId('zipCodeHelp');
    if (!help || (document.documentElement && document.documentElement.lang === 'es')) return;
    // Only use locally defined names for display. Routing and disclosures use the original state logic.
    var code = allowlistedCoverageState(state);
    var slug = code === 'FL' ? 'florida' : Object.keys(STATE_SLUG_TO_CODE).find(function (key) {
      return STATE_SLUG_TO_CODE[key] === code;
    });
    var name = slug && slug.split('-').map(function (word) {
      return word.charAt(0).toUpperCase() + word.slice(1);
    }).join(' ');
    var title = byId('form-title');
    var orlandoShortcut = byId('orlando-plan-shortcut');
    if (title && (!orlandoShortcut || orlandoShortcut.hidden)) {
      title.textContent = name ? 'Start your ' + name + ' plan review' : 'Start your plan review';
    }
    help.textContent = name
      ? 'For coverage in ' + name + ', enter your home ZIP code.'
      : 'Use your home ZIP code for the coverage you want to review.';
  }

  function isOutOfStateMedicareCoverageState(code) {
    if (!code) return false;
    return !hasOwn(LICENSED_MEDICARE_STATES, code);
  }

  function hideFloridaSpecificMedicareTpmo() {
    ['medicareTpmoDisclaimer', 'floridaTpmoInventoryNote'].forEach(function (id) {
      var el = byId(id);
      if (el) el.hidden = true;
    });
    document.querySelectorAll('.footer-tpmo').forEach(function (node) {
      node.hidden = true;
    });
  }

  function hideFloridaTpmoForOutOfState() {
    hideFloridaSpecificMedicareTpmo();
    var generic = byId('medicareGenericTpmoDisclaimer');
    if (generic) generic.hidden = true;
    var note = byId('outOfStateMedicareNote');
    if (note) note.hidden = false;
  }

  function doctorCheckState(zip) {
    var query = new URLSearchParams(landingSearch());
    var state = zipToUsStateCode(zip) || resolveCoverageState(query) || zipToUsStateCode(query.get('zip_code'));
    if (state) return state;
    var tags = [query.get('utm_campaign'), query.get('utm_content')].join(' ');
    return /ohio|kettering|miami[ _-]+valley/i.test(tags) ? 'OH' : '';
  }

  function syncGetHelpMedicareDisclosures(coverageState) {
    var doctorCheckZip = byId('medicare2027Zip');
    if (doctorCheckZip) coverageState = doctorCheckState(doctorCheckZip.value);
    var code = normalizedUsStateCode(coverageState) || allowlistedCoverageState(coverageState);
    if (isOutOfStateMedicareCoverageState(code)) {
      hideFloridaTpmoForOutOfState();
      return;
    }
    var note = byId('outOfStateMedicareNote');
    if (note) note.hidden = true;
    var generic = byId('medicareGenericTpmoDisclaimer');
    if (code && hasOwn(LICENSED_MEDICARE_STATES, code) && code !== 'FL') {
      hideFloridaSpecificMedicareTpmo();
      if (generic) generic.hidden = false;
    } else if (generic) {
      generic.hidden = true;
    }
  }

  var UTM_VALUE_MAX_LENGTH = 64;

  function sanitizeUtmValue(value) {
    var text = String(value || '').trim().toLowerCase();
    if (!text) return '';
    if (/^cid_\d{8,20}$/.test(text)) {
      return text.length <= UTM_VALUE_MAX_LENGTH ? text : text.slice(0, UTM_VALUE_MAX_LENGTH);
    }
    if (/@|(?:\d[\s().-]*){7,}/.test(text)) return '';
    return text.replace(/[^a-z0-9_-]/g, '').slice(0, UTM_VALUE_MAX_LENGTH);
  }

  function approvedCampaignValue(value) {
    var shared = window.LHIMedicareAttribution;
    if (shared && typeof shared.approvedCampaignValue === 'function') {
      try {
        var sharedValue = shared.approvedCampaignValue(value);
        if (sharedValue) return sanitizeUtmValue(sharedValue);
      } catch (e) {
        return sanitizeUtmValue(value);
      }
    }
    return sanitizeUtmValue(value);
  }

  function approvedClickID(value) {
    var text = String(value || '').trim();
    if (!text || text.length > 512) return '';
    return /^[a-z0-9._~-]+$/i.test(text) ? text : '';
  }

  function approvedGoogleCampaignID(value) {
    var text = String(value || '').trim();
    return /^\d{1,20}$/.test(text) ? text : '';
  }

  function readStoredAttribution() {
    if (window.LHI && typeof window.LHI.getAttribution === 'function') {
      try {
        var shared = window.LHI.getAttribution();
        if (shared && typeof shared === 'object') return shared;
      } catch (e) {}
    }
    var match = String(document.cookie || '').match(/(?:^|; )lhi_attr=([^;]*)/);
    if (!match) return {};
    try {
      var parsed = JSON.parse(decodeURIComponent(match[1]));
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function clickAttributionValue(name, queryValue, stored) {
    var fromQuery = String(name || '').indexOf('first_') === 0
      ? ''
      : (String(name || '').indexOf('gad_campaignid') !== -1
        ? approvedGoogleCampaignID(queryValue)
        : approvedClickID(queryValue));
    if (fromQuery) return fromQuery;
    var storedValue = stored && stored[name];
    var storedCurrent = stored && stored[String(name || '').replace(/^first_/, '')];
    var chosen = storedValue || (String(name || '').indexOf('first_') === 0 ? storedCurrent : '');
    return String(name || '').indexOf('gad_campaignid') !== -1
      ? approvedGoogleCampaignID(chosen)
      : approvedClickID(chosen);
  }

  function approvedCampaignTerm(value) {
    var candidate = value;
    var shared = window.LHIMedicareAttribution;
    if (shared && typeof shared.approvedCampaignTerm === 'function') {
      try {
        candidate = shared.approvedCampaignTerm(value);
      } catch (e) {
        return '';
      }
    }
    var text = String(candidate || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!text || text.length > 80) return '';
    if (/@|(?:\d[\s().-]*){7,}/.test(text)) return '';
    return /^[a-z0-9][a-z0-9 ._~+\-]*$/.test(text) ? text : '';
  }

  function referralClass() {
    if (!document.referrer) return 'direct';
    try {
      var referrer = new URL(document.referrer, window.location.origin);
      return referrer.origin === window.location.origin ? 'internal' : 'external';
    } catch (e) {
      return 'direct';
    }
  }

  function validateMedicareSourceTuple(pageKey, ctaKey) {
    var approvedPage = String(pageKey || '');
    var approvedCta = String(ctaKey || '');
    if (!hasOwn(MEDICARE_SOURCE_REGISTRY, approvedPage)) return null;
    var registered = MEDICARE_SOURCE_REGISTRY[approvedPage];
    if (!hasOwn(registered.cta_keys, approvedCta)) return null;
    return {
      source_page_key: approvedPage,
      source_page_role: registered.page_role,
      source_cta_key: approvedCta,
      content_cluster: MEDICARE_CONTENT_CLUSTER
    };
  }

  function landingSearch() {
    if (window.location.search) return String(window.location.search);
    try {
      if (window.LHILandingQuery && window.LHILandingQuery.search != null) {
        return String(window.LHILandingQuery.search || '');
      }
    } catch (e) {}
    try {
      if (window.sessionStorage && typeof window.sessionStorage.getItem === 'function') {
        var stored = JSON.parse(window.sessionStorage.getItem('lhi_landing_query') || 'null');
        if (stored && stored.search != null && stored.pathname === String(window.location.pathname || '/')) {
          return String(stored.search || '');
        }
      }
    } catch (e) {}
    return String(window.location.search || '');
  }

  function medicareSourceContext(qs) {
    if (String(qs.get('intent') || '').toLowerCase() !== 'medicare') return null;

    var shared = window.LHIMedicareAttribution;
    if (shared && typeof shared.sourceContext === 'function') {
      try {
        var sharedContext = shared.sourceContext(qs.toString());
        if (sharedContext) {
          return validateMedicareSourceTuple(sharedContext.source_page_key, sharedContext.source_cta_key);
        }
      } catch (e) {
        return null;
      }
    }

    return validateMedicareSourceTuple(qs.get('source_page_key'), qs.get('source_cta_key'));
  }

  function setValue(id, value) {
    var el = byId(id);
    if (el) el.value = value || '';
  }

  function renderIntentOptions(selectedIntent, hideMedicare) {
    var holder = byId('intentOptions');
    if (!holder) return;
    holder.innerHTML = '';
    var options = INTENT_OPTIONS.slice();
    if (options.indexOf(selectedIntent) === -1 && INTENTS[selectedIntent]) options.unshift(selectedIntent);
    options.forEach(function (key) {
      if (key === 'medicare' && hideMedicare) return;
      var cfg = INTENTS[key];
      var label = document.createElement('label');
      label.className = 'choice';
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'inquiry_type';
      input.value = cfg.label;
      input.required = true;
      input.dataset.intent = key;
      if (key === selectedIntent) input.checked = true;
      input.addEventListener('change', function () { applyIntent(key); });
      var span = document.createElement('span');
      span.textContent = cfg.optionLabel || cfg.label;
      label.append(input, span);
      holder.appendChild(label);
    });
  }

  function renderOptionalFields(intentKey) {
    var holder = byId('optionalFields');
    if (!holder) return;
    holder.innerHTML = '';
    (INTENTS[intentKey].optional || []).forEach(function (fieldKey) {
      var spec = OPTIONAL_FIELDS[fieldKey];
      if (!spec) return;
      var wrap = document.createElement('div');
      wrap.className = spec[1] === 'textarea' ? 'field full' : 'field';
      var label = document.createElement('label');
      var id = 'optional_' + fieldKey;
      label.setAttribute('for', id);
      label.textContent = spec[0];
      var input = spec[1] === 'textarea' ? document.createElement('textarea') : document.createElement('input');
      input.id = id;
      input.name = fieldKey;
      if (spec[1] !== 'textarea') input.type = spec[1];
      if (spec[2]) input.placeholder = spec[2];
      wrap.append(label, input);
      holder.appendChild(wrap);
    });
  }

  function zipToUsStateCode(rawZip) {
    var digits = String(rawZip || '').replace(/\D/g, '').slice(0, 5);
    if (digits.length !== 5) return '';
    if (digits === '06390') return 'NY';
    var p = parseInt(digits.slice(0, 3), 10);
    if (p === 5 || (p >= 100 && p <= 149)) return 'NY';
    if (p >= 10 && p <= 27) return 'MA';
    if (p >= 28 && p <= 29) return 'RI';
    if (p >= 30 && p <= 38) return 'NH';
    if (p >= 39 && p <= 49) return 'ME';
    if (p >= 50 && p <= 59) return 'VT';
    if (p >= 60 && p <= 69) return 'CT';
    if (p >= 70 && p <= 89) return 'NJ';
    if (p >= 150 && p <= 196) return 'PA';
    if (p >= 197 && p <= 199) return 'DE';
    if (p === 200 || (p >= 202 && p <= 205) || p === 569) return 'DC';
    if (p === 201 || (p >= 220 && p <= 246)) return 'VA';
    if (p >= 206 && p <= 219) return 'MD';
    if (p >= 247 && p <= 268) return 'WV';
    if (p >= 270 && p <= 289) return 'NC';
    if (p >= 290 && p <= 299) return 'SC';
    if ((p >= 300 && p <= 319) || p === 398 || p === 399) return 'GA';
    if (p >= 320 && p <= 349) return 'FL';
    if (p >= 350 && p <= 369) return 'AL';
    if (p >= 370 && p <= 385) return 'TN';
    if (p >= 386 && p <= 397) return 'MS';
    if (p >= 400 && p <= 427) return 'KY';
    if (p >= 430 && p <= 459) return 'OH';
    if (p >= 460 && p <= 479) return 'IN';
    if (p >= 480 && p <= 499) return 'MI';
    if (p >= 500 && p <= 528) return 'IA';
    if (p >= 530 && p <= 549) return 'WI';
    if (p >= 550 && p <= 567) return 'MN';
    if (p >= 570 && p <= 577) return 'SD';
    if (p >= 580 && p <= 588) return 'ND';
    if (p >= 590 && p <= 599) return 'MT';
    if (p >= 600 && p <= 629) return 'IL';
    if (p >= 630 && p <= 658) return 'MO';
    if (p >= 660 && p <= 679) return 'KS';
    if (p >= 680 && p <= 693) return 'NE';
    if (p >= 700 && p <= 714) return 'LA';
    if (p >= 716 && p <= 729) return 'AR';
    if (p === 733 || (p >= 750 && p <= 799) || p === 885) return 'TX';
    if (p >= 730 && p <= 749) return 'OK';
    if (p >= 800 && p <= 816) return 'CO';
    if (p >= 820 && p <= 831) return 'WY';
    if (p >= 832 && p <= 838) return 'ID';
    if (p >= 840 && p <= 847) return 'UT';
    if (p >= 850 && p <= 865) return 'AZ';
    if (p >= 870 && p <= 884) return 'NM';
    if (p >= 889 && p <= 898) return 'NV';
    if (p >= 900 && p <= 961) return 'CA';
    if (p >= 967 && p <= 968) return 'HI';
    if (p >= 970 && p <= 979) return 'OR';
    if (p >= 980 && p <= 994) return 'WA';
    if (p >= 995 && p <= 999) return 'AK';
    return '';
  }

  function updateStep2Summary() {
    var summary = byId('step2SummaryText');
    if (!summary) return;
    var zipEl = byId('zipCode');
    var zip = zipEl ? String(zipEl.value || '').trim() : '';
    var checked = document.querySelector && document.querySelector('input[name="inquiry_type"]:checked');
    var label = checked ? String(checked.value || '').trim() : 'Plan Review';
    summary.textContent = (zip ? 'ZIP ' + zip + ' · ' : '') + label;
  }

  function applyIntent(intentKey) {
    var cfg = INTENTS[intentKey] || INTENTS[DEFAULT_INTENT];
    setValue('normalizedIntentInput', intentKey);
    setValue('lineOfBusinessInput', cfg.line);
    setValue('contentNameInput', cfg.content);
    setValue('subjectInput', cfg.subject);
    var form = byId('leadForm');
    if (form) form.setAttribute('data-funnel-name', cfg.content);
    var copy = byId('intent-copy');
    if (copy) copy.textContent = cfg.intro;
    var eyebrow = byId('intent-eyebrow');
    if (eyebrow) eyebrow.textContent = intentKey === 'not-sure' ? 'Plan Review' : cfg.label;
    var privacyNote = byId('optionalPrivacyNote');
    if (privacyNote) privacyNote.hidden = false;
    var healthSherpa = byId('healthSherpaSecondary');
    if (healthSherpa) healthSherpa.hidden = !hasOwn(HEALTHSHERPA_INTENTS, intentKey);
    renderOptionalFields(intentKey);
    updateStep2Summary();
  }

  function currentStep() {
    var visible = document.querySelector('.form-step:not([hidden])');
    return visible ? Number(visible.getAttribute('data-step')) : 1;
  }

  function showStep(step, focusTitle) {
    document.querySelectorAll('.form-step').forEach(function (node) {
      node.hidden = Number(node.getAttribute('data-step')) !== step;
    });
    var progress = byId('progressText');
    if (progress) progress.textContent = 'Step ' + step + ' of 2';
    document.querySelectorAll('.form-stepper [data-stepper]').forEach(function (node) {
      if (Number(node.getAttribute('data-stepper')) === step) {
        node.setAttribute('aria-current', 'step');
      } else {
        node.removeAttribute('aria-current');
      }
    });
    if (step === 2) updateStep2Summary();
    var title = document.querySelector('.form-step[data-step="' + step + '"] h2');
    if (focusTitle && title && title.focus) title.focus();
  }

  function showError(message) {
    var box = byId('errorSummary');
    var status = byId('formStatus');
    if (status) {
      status.textContent = message || '';
    }
    if (!box) return;
    box.textContent = message;
    box.hidden = !message;
    if (message && typeof box.scrollIntoView === 'function') {
      try { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }
  }

  function validateStep(step) {
    showError('');
    if (step === 1) {
      var zipEl = byId('zipCode');
      var cleanZip = zipEl ? String(zipEl.value || '').replace(/\D/g, '').slice(0, 5) : '';
      if (zipEl && zipEl.value !== cleanZip && cleanZip) zipEl.value = cleanZip;
      if (!/^\d{5}$/.test(cleanZip)) {
        showError('Enter your 5-digit ZIP code to continue.');
        if (zipEl && typeof zipEl.focus === 'function') zipEl.focus();
        return false;
      }
      var derivedState = zipToUsStateCode(cleanZip);
      if (derivedState) {
        setValue('coverageStateInput', derivedState);
        setValue('stateInput', derivedState);
        syncGetHelpMedicareDisclosures(derivedState);
      }
      if (!document.querySelector('input[name="inquiry_type"]:checked')) {
        showError('Choose what you need help with.');
        return false;
      }
    }
    return true;
  }

  var ATTRIBUTION_COOKIE_KEYS = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'gclid',
    'gbraid',
    'wbraid',
    'gad_campaignid',
    'first_gclid',
    'first_gbraid',
    'first_wbraid',
    'first_gad_campaignid'
  ];

  function storedAttributionValue(name, value) {
    if (String(name || '').indexOf('gad_campaignid') !== -1) return approvedGoogleCampaignID(value);
    if (name === 'utm_term') return approvedCampaignTerm(value);
    if (String(name || '').indexOf('utm_') === 0) return approvedCampaignValue(value);
    return approvedClickID(value);
  }

  function persistClickIds(stored, qs) {
    var next = {};
    ATTRIBUTION_COOKIE_KEYS.forEach(function (key) {
      var value = storedAttributionValue(key, stored && stored[key]);
      if (value) next[key] = value;
    });
    var changed = false;
    ['gclid', 'gbraid', 'wbraid', 'gad_campaignid'].forEach(function (name) {
      var incoming = clickAttributionValue(name, qs.get(name), {});
      if (!incoming) return;
      if (next[name] !== incoming) {
        next[name] = incoming;
        changed = true;
      }
      if (!next['first_' + name]) {
        next['first_' + name] = incoming;
        changed = true;
      }
    });
    if (!changed) return next;
    var days = 90;
    var secure = window.location && window.location.protocol === 'https:' ? '; Secure' : '';
    var expires = '';
    try {
      var dt = new Date();
      dt.setTime(dt.getTime() + days * 86400000);
      expires = '; expires=' + dt.toUTCString();
    } catch (e) {}
    document.cookie = 'lhi_attr=' + encodeURIComponent(JSON.stringify(next)) + expires + '; path=/; SameSite=Lax' + secure;
    return next;
  }

  function readAbVariantForForm() {
    if (window.LHIAbVariant && typeof window.LHIAbVariant.getVariant === 'function') {
      return window.LHIAbVariant.getVariant();
    }
    try {
      var match = String(document.cookie || '').match(/(?:^|; )lhi_ab_variant=([^;]*)/);
      if (!match) return 'control';
      var text = decodeURIComponent(match[1]).trim().toLowerCase();
      if (text === 'home-hero-primary-b') return text;
    } catch (e) {}
    return 'control';
  }

  function initAttribution() {
    var qs = new URLSearchParams(landingSearch());
    var stored = persistClickIds(readStoredAttribution(), qs);
    var medicareSource = medicareSourceContext(qs);
    var initialZip = qsValue(qs, 'zip_code');
    var resolvedState = resolveCoverageState(qs) || zipToUsStateCode(initialZip);
    setValue('zipCode', qsValue(qs, 'zip_code'));
    setValue('coverageStateInput', resolvedState);
    setValue('stateInput', resolvedState);
    setValue('sourcePageInput', String(window.location.pathname || '/').slice(0, 160));
    setValue('referralPageInput', referralClass());
    setValue('sourcePageKeyInput', medicareSource && medicareSource.source_page_key);
    setValue('sourcePageRoleInput', medicareSource && medicareSource.source_page_role);
    setValue('sourceCtaKeyInput', medicareSource && medicareSource.source_cta_key);
    setValue('contentClusterInput', medicareSource && medicareSource.content_cluster);
    setValue('productInterestInput', qsValue(qs, 'product'));
    setValue('planInterestInput', qsValue(qs, 'plan'));
    setValue('utmSourceInput', approvedCampaignValue(qs.get('utm_source')) || approvedCampaignValue(stored.utm_source));
    setValue('utmMediumInput', approvedCampaignValue(qs.get('utm_medium')) || approvedCampaignValue(stored.utm_medium));
    setValue('utmCampaignInput', approvedCampaignValue(qs.get('utm_campaign')) || approvedCampaignValue(stored.utm_campaign));
    setValue('utmTermInput', approvedCampaignTerm(qs.get('utm_term')) || approvedCampaignTerm(stored.utm_term));
    setValue('utmContentInput', approvedCampaignValue(qs.get('utm_content')) || approvedCampaignValue(stored.utm_content));
    setValue('gclidInput', clickAttributionValue('gclid', qs.get('gclid'), stored));
    setValue('gbraidInput', clickAttributionValue('gbraid', qs.get('gbraid'), stored));
    setValue('wbraidInput', clickAttributionValue('wbraid', qs.get('wbraid'), stored));
    setValue('gadCampaignIdInput', clickAttributionValue('gad_campaignid', qs.get('gad_campaignid'), stored));
    setValue('firstGclidInput', clickAttributionValue('first_gclid', qs.get('first_gclid'), stored));
    setValue('firstGbraidInput', clickAttributionValue('first_gbraid', qs.get('first_gbraid'), stored));
    setValue('firstWbraidInput', clickAttributionValue('first_wbraid', qs.get('first_wbraid'), stored));
    setValue('firstGadCampaignIdInput', clickAttributionValue('first_gad_campaignid', qs.get('first_gad_campaignid'), stored));
    setValue('abVariantInput', readAbVariantForForm());
    if (window.LHILeadFirstTouch && typeof window.LHILeadFirstTouch.applyToForm === 'function') {
      var leadForm = byId('leadForm');
      if (leadForm) window.LHILeadFirstTouch.applyToForm(leadForm);
    }
    var startedAt = String(Date.now());
    setValue('startedAtInput', startedAt);
    try { setValue('humanCheckInput', btoa(startedAt + ':lakeland-human')); } catch (e) {}
  }

  function autoSyncPreferredContact(form) {
    if (!form) return;
    var prefSelect = byId('preferredContact');
    if (!prefSelect || prefSelect.__lhiUserTouched) return;
    var hasCall = Boolean(form.consent_call && form.consent_call.checked);
    var hasSms = Boolean(form.consent_sms && form.consent_sms.checked);
    var hasEmail = Boolean(form.consent_email && form.consent_email.checked);
    var count = (hasCall ? 1 : 0) + (hasSms ? 1 : 0) + (hasEmail ? 1 : 0);
    if (count > 1) prefSelect.value = 'First available';
    else if (hasCall) prefSelect.value = 'Phone call';
    else if (hasSms) prefSelect.value = 'Text message';
    else if (hasEmail) prefSelect.value = 'Email';
    else prefSelect.value = 'First available';
  }

  function initSubmitState() {
    var form = byId('leadForm');
    var status = byId('formStatus');
    var button = byId('submitButton');
    if (!form || form.__lhiSubmitGuardWired) return;
    form.__lhiSubmitGuardWired = true;
    var prefSelect = byId('preferredContact');
    if (prefSelect) {
      prefSelect.addEventListener('change', function () {
        prefSelect.__lhiUserTouched = true;
      });
    }
    ['consent_call', 'consent_sms', 'consent_email'].forEach(function (name) {
      var cb = form[name];
      if (cb && typeof cb.addEventListener === 'function') {
        cb.addEventListener('change', function () {
          autoSyncPreferredContact(form);
        });
      }
    });
    form.addEventListener('submit', function (event) {
      autoSyncPreferredContact(form);
      var zipEl = byId('zipCode');
      if (zipEl && /^\d{5}$/.test(String(zipEl.value || '').trim())) {
        var zipState = zipToUsStateCode(zipEl.value);
        if (zipState) {
          setValue('coverageStateInput', zipState);
          setValue('stateInput', zipState);
        }
      }
      if (!form.checkValidity()) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showError('Complete the required contact fields and consent before sending.');
        return;
      }
      var preferred = String(form.preferred_contact_method && form.preferred_contact_method.value || '').toLowerCase();
      var hasPhone = Boolean(form.phone && String(form.phone.value || '').trim());
      var hasEmail = Boolean(form.email && String(form.email.value || '').trim());
      var callOk = Boolean(form.consent_call && form.consent_call.checked && hasPhone);
      var smsOk = Boolean(form.consent_sms && form.consent_sms.checked && hasPhone);
      var emailOk = Boolean(form.consent_email && form.consent_email.checked && hasEmail);
      var preferredOk =
        (preferred === 'phone call' && callOk) ||
        (preferred === 'text message' && smsOk) ||
        (preferred === 'email' && emailOk) ||
        (preferred === 'first available' && (callOk || smsOk || emailOk));

      if (!preferredOk) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showError('Authorize the preferred contact channel and provide the matching phone number or email address.');
        if (status) status.textContent = '';
        return;
      }
      if (window.LHILeadFirstTouch && typeof window.LHILeadFirstTouch.applyToForm === 'function') {
        window.LHILeadFirstTouch.applyToForm(form);
      }
      setValue('consentRequestStateInput', form.consent_request && form.consent_request.checked ? 'granted' : 'not_granted');
      setValue('consentCallStateInput', form.consent_call && form.consent_call.checked ? 'granted' : 'not_granted');
      setValue('consentSmsStateInput', form.consent_sms && form.consent_sms.checked ? 'granted' : 'not_granted');
      setValue('consentEmailStateInput', form.consent_email && form.consent_email.checked ? 'granted' : 'not_granted');
      setValue('consentRecordedAtInput', new Date().toISOString());
      if (status) status.textContent = 'Sending your request...';
      if (button) {
        if (!button.dataset.lhiOrigLabel) {
          button.dataset.lhiOrigLabel = button.textContent || 'Send Request';
        }
        button.disabled = true;
        button.textContent = 'Sending...';
      }
    }, { capture: true });

    function resetGetHelpSubmitUi(detail) {
      if (button) {
        button.disabled = false;
        if (button.dataset.lhiOrigLabel) button.textContent = button.dataset.lhiOrigLabel;
      }
      if (status) status.textContent = '';
      if (detail && detail.message) {
        showError(String(detail.message));
      }
    }

    form.addEventListener('lhi:lead-api-error', function (evt) {
      resetGetHelpSubmitUi(evt && evt.detail);
    });
    document.addEventListener('lhi:lead-api-reset', function (evt) {
      if (!evt || !evt.detail || !evt.detail.form || evt.detail.form === form) {
        resetGetHelpSubmitUi(evt && evt.detail);
      }
    });
  }

  // Wire the contact check as soon as this deferred script runs, so it is
  // registered before funnel.js adds the listener that sends the lead. The
  // check must run first in every browser, not only where capture listeners
  // at the form happen to fire before bubble ones.
  if (document.readyState === 'interactive' || document.readyState === 'complete') {
    initSubmitState();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initAttribution();
    var qs = new URLSearchParams(landingSearch());
    var initialZip = qsValue(qs, 'zip_code');
    var coverageState = resolveCoverageState(qs) || zipToUsStateCode(initialZip);
    var hideMedicare = isOutOfStateMedicareCoverageState(coverageState);
    var storedAttr = readStoredAttribution();
    var selected = qs.has('intent') ? normalizeIntent(qs.get('intent')) : 'under-65';
    var product = qs.get('product');
    var utmCampaign = String(qs.get('utm_campaign') || (storedAttr && storedAttr.utm_campaign) || '').toLowerCase();
    if (!hideMedicare && (product === 'medicare' || product === 'medicare-advantage')) selected = 'medicare';
    else if (!hideMedicare && !qs.has('intent') && !product && (utmCampaign.indexOf('medicare') !== -1 || utmCampaign.indexOf('aep') !== -1 || /(?:^|[_-])ma(?:[_-]|$)/.test(utmCampaign))) selected = 'medicare';
    if (hideMedicare && selected === 'medicare') selected = 'under-65';
    renderIntentOptions(selected, hideMedicare);
    applyIntent(selected);
    updateZipHelp(zipToUsStateCode(initialZip) || coverageState);
    syncGetHelpMedicareDisclosures(coverageState);
    if (hideMedicare) {
      window.addEventListener('load', function () {
        syncGetHelpMedicareDisclosures(coverageState);
      });
    }

    var zipEl = byId('zipCode');
    if (zipEl) {
      ['focus', 'input', 'change'].forEach(function (evtName) {
        zipEl.addEventListener(evtName, function () {
          if (typeof window.lhiTrackFormStart === 'function') {
            try { window.lhiTrackFormStart('leadForm'); } catch (e) {}
          }
          var cleaned = String(zipEl.value || '').replace(/\D/g, '').slice(0, 5);
          var derived = zipToUsStateCode(cleaned);
          updateZipHelp(cleaned.length === 5 ? derived : coverageState);
          if (cleaned.length === 5) {
            if (derived) {
              setValue('coverageStateInput', derived);
              setValue('stateInput', derived);
              syncGetHelpMedicareDisclosures(derived);
            }
            updateStep2Summary();
          }
        });
      });
      zipEl.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Enter' && currentStep() === 1) {
          ev.preventDefault();
          var nextBtn = byId('step1ContinueButton');
          if (nextBtn) nextBtn.click();
        }
      });
    }

    showStep(1, false);
    if (/^\d{5}$/.test(initialZip) && (qs.has('intent') || qs.has('product'))) {
      if (typeof window.lhiTrackFormStart === 'function') {
        try { window.lhiTrackFormStart('leadForm'); } catch (e) {}
      }
      showStep(2, false);
    }

    document.querySelectorAll('[data-next]').forEach(function (button) {
      button.addEventListener('click', function () {
        if (typeof window.lhiTrackFormStart === 'function') {
          try { window.lhiTrackFormStart('leadForm'); } catch (e) {}
        }
        var step = currentStep();
        if (validateStep(step)) showStep(Math.min(2, step + 1), true);
      });
    });

    document.querySelectorAll('[data-prev]').forEach(function (button) {
      button.addEventListener('click', function () {
        showError('');
        showStep(Math.max(1, currentStep() - 1), true);
      });
    });

    initSubmitState();
    applySpanishIfRequested(qs);
  });

  function isSpanishRequest(qs) {
    if (!qs) return false;
    var lang = String(qs.get('lang') || '').toLowerCase();
    var utmSource = String(qs.get('utm_source') || '').toLowerCase();
    return lang === 'es' || utmSource.indexOf('-es') !== -1;
  }

  var ES_INTENT_LABELS = {
    'under-65': 'Cobertura de salud para mí o mi familia',
    'lost-coverage': 'Estoy perdiendo o cambiando de cobertura',
    'medicare': 'Necesito ayuda con Medicare',
    'dental-vision': 'Necesito cobertura dental o de visión',
    'current-client-review': 'Ya tengo cobertura y necesito ayuda',
    'not-sure': 'Aún no estoy seguro(a)'
  };

  var ES_INTENT_INTROS = {
    'under-65': 'Revise opciones individuales y familiares según su cobertura actual, fecha de finalización, hogar, médicos y medicamentos.',
    'aca': 'Reciba orientación sobre el Mercado ACA según su cobertura, tamaño del hogar, ingresos estimados, médicos y próximos pasos.',
    'medicare': 'Comience con su situación de Medicare y su consulta general. No ingrese nombres de medicamentos, detalles médicos, números de póliza, números de Medicare ni números de Seguro Social en este formulario.',
    'lost-coverage': 'Revise cuándo termina su cobertura, su estado de COBRA y los próximos pasos del Período de Inscripción Especial.',
    'dental-vision': 'Revise opciones dentales y de visión según su código postal y cuándo necesita cobertura.',
    'current-client-review': 'Solicite una revisión de su plan actual para renovación, médicos, medicamentos, facturación o tarjetas de identificación.',
    'not-sure': 'Comience con el cambio de cobertura, fecha límite o pregunta sobre planes que necesita resolver.'
  };

  function applySpanishIfRequested(qs) {
    if (!isSpanishRequest(qs)) return;
    document.documentElement.lang = 'es';
    document.title = 'Solicite una revisión de su plan | Lakeland Health Insurance';
    var eyebrow = byId('intent-eyebrow');
    if (eyebrow) eyebrow.textContent = 'Revisión de Planes en Florida con Licencia';
    var h1 = byId('get-help-title');
    if (h1) h1.textContent = 'Solicite una revisión de su plan con un agente con licencia.';
    var copy = byId('intent-copy');
    if (copy) copy.textContent = 'Inicie una revisión con David Huff, agente de seguros de salud con licencia en Florida (FL #W371813). Ingrese su código postal de 5 dígitos y el tipo de cobertura. Una revisión no es una inscripción.';
    var step1Title = byId('form-title');
    if (step1Title) step1Title.textContent = 'Comience la revisión de su plan en Florida';
    var step1Help = document.querySelector('.form-step[data-step="1"] .step-help');
    if (step1Help) step1Help.textContent = 'Ingrese su código postal de 5 dígitos y elija el tipo de cobertura.';
    var zipLabel = document.querySelector('label[for="zipCode"]');
    if (zipLabel) zipLabel.textContent = 'Código postal de 5 dígitos';
    var zipHelp = byId('zipCodeHelp');
    if (zipHelp) zipHelp.textContent = 'Use el código postal donde utilizará la cobertura.';
    var step1Btn = byId('step1ContinueButton');
    if (step1Btn) step1Btn.textContent = 'Continuar';
    var stepper1 = document.querySelector('[data-stepper="1"]');
    if (stepper1) stepper1.textContent = '1. Código postal y cobertura';
    var stepper2 = document.querySelector('[data-stepper="2"]');
    if (stepper2) stepper2.textContent = '2. Contacto y autorización';
    var editBtn = document.querySelector('.step2-summary-edit');
    if (editBtn) editBtn.textContent = 'Editar código postal / cobertura';
    var step2Title = document.querySelector('.form-step[data-step="2"] h2');
    if (step2Title) step2Title.textContent = '¿Cómo debe comunicarse David con usted?';
    var step2Help = document.querySelector('.form-step[data-step="2"] .step-help');
    if (step2Help) step2Help.textContent = 'Ingrese sus datos de contacto y autorice cómo puede comunicarse David.';
    var nameLabel = document.querySelector('label[for="fullName"]');
    if (nameLabel) nameLabel.textContent = 'Nombre completo';
    var phoneLabel = document.querySelector('label[for="phone"]');
    if (phoneLabel) phoneLabel.textContent = 'Teléfono (si autoriza llamadas o textos)';
    var emailLabel = document.querySelector('label[for="email"]');
    if (emailLabel) emailLabel.textContent = 'Correo electrónico (si autoriza correo)';
    var submitBtn = byId('submitButton');
    if (submitBtn) submitBtn.textContent = 'Enviar mi solicitud';
    var prevBtn = document.querySelector('.form-step[data-step="2"] .ghost-button[data-prev]');
    if (prevBtn) prevBtn.textContent = 'Atrás';
    document.querySelectorAll('#intentOptions input[name="inquiry_type"]').forEach(function (input) {
      var key = input.dataset && input.dataset.intent;
      var span = input.parentElement && input.parentElement.querySelector('span');
      if (key && span && ES_INTENT_LABELS[key]) {
        span.textContent = ES_INTENT_LABELS[key];
      }
      input.addEventListener('change', function () {
        if (copy && ES_INTENT_INTROS[key]) copy.textContent = ES_INTENT_INTROS[key];
      });
    });
  }

  window.LHIGetHelpIntake = {
    normalizeIntent: normalizeIntent,
    intents: INTENTS,
    optionalFields: OPTIONAL_FIELDS,
    approvedCampaignValue: approvedCampaignValue,
    approvedCampaignTerm: approvedCampaignTerm,
    approvedClickID: approvedClickID,
    approvedGoogleCampaignID: approvedGoogleCampaignID,
    clickAttributionValue: clickAttributionValue,
    persistClickIds: persistClickIds,
    landingSearch: landingSearch,
    initAttribution: initAttribution,
    readStoredAttribution: readStoredAttribution,
    referralClass: referralClass,
    medicareSourceContext: medicareSourceContext,
    allowlistedCoverageState: allowlistedCoverageState,
    normalizedUsStateCode: normalizedUsStateCode,
    coverageStateFromReferrer: coverageStateFromReferrer,
    resolveCoverageState: resolveCoverageState,
    doctorCheckState: doctorCheckState,
    syncGetHelpMedicareDisclosures: syncGetHelpMedicareDisclosures,
    isOutOfStateMedicareCoverageState: isOutOfStateMedicareCoverageState,
    licensedMedicareStates: LICENSED_MEDICARE_STATES
  };
})();
