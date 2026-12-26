// Site settings. After deploying the Apps Script web app, paste its address
// (it ends in /exec) between the quotes below and commit the file.
// While it is empty the site runs in demo mode: progress stays in this browser
// only, and the demo PINs are 1234 (child) and 123456 (parent).
export const API_URL = 'https://script.google.com/macros/s/AKfycbwTTspVDHCmrcssARaZm9fiknKNdZD7qmauJo_tPwoHBvoCFYzJlGPZinwcMX-AcvR-Kw/exec';

export const SITE_NAME = 'Vedika Brain Gym';
export const DEFAULT_CUTOFF = '20:30'; // no new session after this time (IST)
export const GAME_BLOCK_SEC = 240;    // about 4 minutes per game
export const OLY_NEW_SEC = 600;       // 10 minutes of new Olympiad questions
export const OLY_NEW_MAX = 10;
export const OLY_REVIEW_SEC = 180;    // 3 minutes of review
export const MINITEST_QUESTIONS = 8;
export const MINITEST_SEC = 8 * 103;  // SOF pace: 60 min for 35 questions
export const SCHOOL_SEC = 12 * 60;    // school revision sub-session (separate from the daily session)
export const SCHOOL_CHECK_FROM = '2027-01-02'; // first Saturday school check (Prasad, 26 Dec 2026: "count from next Saturday")
export const SCHOOL_CHECK_Q = 10;
