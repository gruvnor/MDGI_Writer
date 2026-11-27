/**
 * MDGI Builder — Sample Placeholder Fixture (44-Series Medical Group Instruction)
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  function getSampleMdgi() {
    return {
      schemaVersion: 1,
      metadata: {
        commandAuthority: 'BY ORDER OF THE COMMANDER',
        parentUnit: '[XXTH MEDICAL GROUP]',
        unitCode: '[XX MDG]',
        seriesNumber: '44-101',
        date: '2026-11-27',
        category: 'Medical',
        title: '[CLINICAL QUALITY AND PATIENT SAFETY PROGRAM]',
        complianceMandatory: true,
        accessibility: 'Publications and forms are available on the [XX MDG SharePoint] website for downloading or ordering.',
        releasability: 'There are no releasability restrictions on this publication.',
        opr: '[XX MDG/SGH]',
        certifiedBy: '[XX MDG/CC]',
        supersedes: '[XX MDGI 44-101, 15 March 2023]',
        implementingStatement: 'This instruction implements AFI 44-119, Medical Quality Operations, and establishes local clinical quality and patient safety procedures for [XXth Medical Group] personnel.',
        recordsDisposition: 'Ensure all records generated as a result of processes prescribed in this publication adhere to AFI 33-322, Records Management and Information Governance Program, and are disposed in accordance with the Air Force Records Disposition Schedule, which is located in the Air Force Records Information Management System.',
        dafForm847: 'Refer recommended changes and questions about this publication to the Office of Primary Responsibility (OPR) using the DAF Form 847, Recommendation for Change of Publication.',
        summaryOfChanges: 'This document has been substantially revised and needs to be completely reviewed. Major changes include updated incident reporting timelines, revised flight-level quality review workflows, and updated DAF Form 847 routing.',
        signerName: '[JANE A. DOE, Col, USAF, MC]',
        signerTitle: '[Commander, XXth Medical Group]'
      },
      includeToc: true,
      chapters: [
        {
          id: 'ch_1',
          title: 'OVERVIEW',
          paragraphs: [
            {
              id: 'p_1_1',
              level: 1,
              heading: 'Purpose.',
              text: 'This instruction establishes standardized procedures for reporting, reviewing, and resolving clinical quality and patient safety events across the [XXth Medical Group (XX MDG)].'
            },
            {
              id: 'p_1_2',
              level: 1,
              heading: 'Applicability.',
              text: 'This instruction applies to all military, civilian, and contractor personnel assigned or attached to the [XX MDG].'
            }
          ]
        },
        {
          id: 'ch_2',
          title: 'ROLES AND RESPONSIBILITIES',
          paragraphs: [
            {
              id: 'p_2_1',
              level: 1,
              heading: 'Medical Group Commander ([XX MDG/CC]).',
              text: 'Provides executive oversight of the Clinical Quality and Patient Safety Program and chairs the quarterly Executive Quality Committee.'
            },
            {
              id: 'p_2_2',
              level: 1,
              heading: 'Chief of Medical Staff ([XX MDG/SGH]).',
              text: 'Serves as the Office of Primary Responsibility (OPR) for this instruction and oversees peer review and patient safety investigations.'
            },
            {
              id: 'p_2_3',
              level: 1,
              heading: 'Flight Commanders and Clinic Leads.',
              text: 'Ensure all assigned personnel complete annual patient safety training and submit event reports within required timelines.'
            }
          ]
        },
        {
          id: 'ch_3',
          title: 'PROCEDURES',
          paragraphs: [
            {
              id: 'p_3_1',
              level: 1,
              heading: 'Event Reporting.',
              text: 'Any staff member who observes or is involved in a patient safety event or near miss will enter a report into the Joint Patient Safety Reporting (JPSR) system within 24 hours.'
            },
            {
              id: 'p_3_2',
              level: 2,
              heading: 'Immediate Escalation.',
              text: 'Sentinel events or events resulting in serious patient harm must be verbally reported immediately to the Flight Commander and [XX MDG/SGH].'
            },
            {
              id: 'p_3_3',
              level: 1,
              heading: 'Monthly Trend Review.',
              text: 'The Patient Safety Manager will compile de-identified JPSR trends and brief the Executive Quality Committee monthly.'
            }
          ]
        }
      ],
      attachment1: {
        title: 'GLOSSARY OF REFERENCES AND SUPPORTING INFORMATION',
        references: [
          { citation: 'AFI 33-322, Records Management and Information Governance Program' },
          { citation: 'AFI 44-119, Medical Quality Operations' },
          { citation: 'DAFI 90-160, Publications and Forms Management' },
          { citation: 'DAFMAN 90-161, Publishing Processes and Procedures' }
        ],
        prescribedForms: [],
        adoptedForms: [
          { number: 'DAF Form 847', title: 'Recommendation for Change of Publication' }
        ],
        abbreviations: [
          { term: 'DAF', definition: 'Department of the Air Force' },
          { term: 'JPSR', definition: 'Joint Patient Safety Reporting' },
          { term: 'MDG', definition: 'Medical Group' },
          { term: 'MDGI', definition: 'Medical Group Instruction' },
          { term: 'OPR', definition: 'Office of Primary Responsibility' }
        ],
        terms: [
          { term: 'Near Miss', definition: 'An event or situation that could have resulted in an accident, injury, or illness, but did not, either by chance or through timely intervention.' }
        ]
      },
      attachments: [
        {
          id: 'att_2',
          title: 'PATIENT SAFETY ESCALATION CHECKLIST',
          body: '1. Stabilize the patient and ensure immediate clinical safety.\n2. Preserve any involved medical devices, packaging, or medications.\n3. Notify the Flight Commander and [XX MDG/SGH] immediately.\n4. Submit a JPSR report within 24 hours.'
        }
      ]
    };
  }

  MB.Fixtures = {
    getSampleMdgi: getSampleMdgi
  };
})(window);
