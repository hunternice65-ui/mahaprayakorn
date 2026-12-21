/**
 * Mahaprayakorn Zi Wei Dou Shu ruleset
 * Version 0.2.0
 *
 * Scope: local civil birth time; Chinese-calendar conversion via Intl;
 * month/hour method for Ming/Body palaces; twelve-palace branch assignment.
 *
 * Important: This is a documented baseline convention, not a claim that all
 * Zi Wei schools use identical rules. Five-element bureau, major-star placement,
 * transformations and decade cycles remain disabled until reference charts
 * and school-specific rules are verified.
 */
export const RULESET = Object.freeze({
  id: "mahaprayakorn-ziwei-baseline",
  version: "0.2.0",
  school: "Traditional month-hour baseline (school-specific extensions pending)",
  calendar: "ECMA-402 Intl Chinese calendar",
  birthTime: "Local civil clock time; no true-solar-time correction",
  palaceDirection: "Reverse branch sequence from Ming palace",
  status: "FOUNDATION_CALCULATION",
  enabled: Object.freeze([
    "Gregorian-to-Chinese-lunar-date",
    "birth-hour-branch",
    "ming-palace",
    "body-palace",
    "twelve-palace-branch-layout"
  ]),
  pending: Object.freeze([
    "year-stem-and-palace-stem",
    "five-element-bureau",
    "zi-wei-major-star",
    "four-transformations",
    "auxiliary-stars",
    "decade-cycles",
    "annual-and-monthly-cycles"
  ])
});
