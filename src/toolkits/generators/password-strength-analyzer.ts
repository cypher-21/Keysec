/**
 * Password Strength & Entropy Analyzer
 * Computes character pool size, Shannon entropy with heuristic pattern penalties,
 * realistic crack times across 4 hardware/scenario tiers, and criteria checklist.
 * 
 * STRICT NO-EMOJI POLICY: Professional typography and Lucide SVG icons only.
 */

import { PasswordStrengthData, PasswordCriteriaItem, CrackTimeScenario } from './password-strength-dashboard';

export function analyzePasswordStrength(password: string): { output: string; data: PasswordStrengthData } {
    const pwd = password || '';
    const length = pwd.length;

    if (length === 0) {
        const emptyData: PasswordStrengthData = {
            length: 0,
            score: 0,
            grade: 'Very Weak',
            entropyBits: 0,
            poolSize: 0,
            lowercaseCount: 0,
            uppercaseCount: 0,
            digitCount: 0,
            symbolCount: 0,
            criteria: [
                { id: 'length-8', label: 'Minimum length (8+ chars)', met: false, description: 'Baseline defense against brute-force attacks' },
                { id: 'length-12', label: 'Standard length (12+ chars)', met: false, description: 'Recommended baseline for web accounts' },
                { id: 'length-16', label: 'Enterprise length (16+ chars)', met: false, description: 'High defense against offline GPU clusters' },
                { id: 'has-lower', label: 'Lowercase letters (a-z)', met: false, description: 'Expands pool by 26 character variations' },
                { id: 'has-upper', label: 'Uppercase letters (A-Z)', met: false, description: 'Expands pool by 26 character variations' },
                { id: 'has-digit', label: 'Numeric digits (0-9)', met: false, description: 'Expands pool by 10 numeric variations' },
                { id: 'has-symbol', label: 'Special symbols', met: false, description: 'Adds punctuation and special symbols' },
                { id: 'no-repeat', label: 'No repetitive characters', met: false, description: 'No consecutive identical characters (3+)' },
                { id: 'no-sequence', label: 'No sequential patterns', met: false, description: 'No predictable runs (e.g., abc, 123, qwerty)' },
            ],
            crackTimes: [
                { scenario: 'Online Throttled', description: 'Rate-limited web login', rate: '100 guesses/sec', timeDisplay: 'Instant (< 1s)', level: 'instant' },
                { scenario: 'Online Fast', description: 'API without rate limiting', rate: '1,000 guesses/sec', timeDisplay: 'Instant (< 1s)', level: 'instant' },
                { scenario: 'Offline Fast GPU', description: 'MD5/NTLM Hashcat cluster', rate: '100B hashes/sec', timeDisplay: 'Instant (< 1s)', level: 'instant' },
                { scenario: 'Offline Slow KDF', description: 'Argon2id / bcrypt KDF', rate: '10,000 hashes/sec', timeDisplay: 'Instant (< 1s)', level: 'instant' },
            ],
            warnings: ['No password entered.'],
            suggestions: ['Enter a password to inspect complexity, entropy, and crack resistance.'],
        };

        const emptyText = [
            'PASSWORD STRENGTH AUDIT',
            '',
            'SUMMARY',
            '  Score:        0/100',
            '  Grade:        Very Weak',
            '  Entropy:      0.0 bits',
            '  Pool Size:    0 characters',
            '  Length:       0 characters',
            '',
            'ADVISORY & RECOMMENDATIONS',
            '  WARNING:    No password entered.',
            '  SUGGESTION: Enter a password to inspect complexity, entropy, and crack resistance.',
            '',
        ].join('\n');

        return {
            output: emptyText,
            data: emptyData,
        };
    }

    const lowercaseCount = (pwd.match(/[a-z]/g) || []).length;
    const uppercaseCount = (pwd.match(/[A-Z]/g) || []).length;
    const digitCount = (pwd.match(/[0-9]/g) || []).length;
    const symbolCount = (pwd.match(/[^a-zA-Z0-9]/g) || []).length;

    let poolSize = 0;
    if (lowercaseCount > 0) poolSize += 26;
    if (uppercaseCount > 0) poolSize += 26;
    if (digitCount > 0) poolSize += 10;
    if (symbolCount > 0) poolSize += 33;
    if (poolSize === 0) poolSize = 1;

    const uniqueChars = new Set(pwd).size;
    const uniquenessRatio = uniqueChars / Math.max(length, 1);

    // Deduct repetitive consecutive characters (e.g. "aaa", "111")
    const repeatMatches = pwd.match(/(.)\1{2,}/gi) || [];
    const repeatPenalty = repeatMatches.reduce((acc, match) => acc + (match.length * 2.5), 0);

    // Sequential runs and common keyboard walks
    let sequenceCount = 0;
    const lower = pwd.toLowerCase();
    for (let i = 0; i < lower.length - 2; i++) {
        const c1 = lower.charCodeAt(i);
        const c2 = lower.charCodeAt(i + 1);
        const c3 = lower.charCodeAt(i + 2);
        if ((c2 === c1 + 1 && c3 === c2 + 1) || (c2 === c1 - 1 && c3 === c2 - 1)) {
            sequenceCount++;
        }
    }
    const walks = ['qwerty', 'asdfgh', 'zxcvbn', '123456', 'password', 'admin'];
    for (const walk of walks) {
        if (lower.includes(walk)) {
            sequenceCount += 3;
        }
    }

    // Shannon / Pool Entropy calculation: E = L * log2(R) * uniquenessAdjustment - penalties
    const rawEntropy = length * (Math.log2(poolSize) || 1);
    let effectiveEntropy = rawEntropy * Math.pow(uniquenessRatio, 0.35);
    effectiveEntropy = Math.max(0, effectiveEntropy - (repeatPenalty + sequenceCount * 3.5));
    const entropyBits = Math.round(effectiveEntropy * 10) / 10;

    // Score (0-100) calibration
    let score = 0;
    if (entropyBits < 28) {
        score = Math.min(24, Math.max(5, Math.round((entropyBits / 28) * 24)));
    } else if (entropyBits < 45) {
        score = 25 + Math.round(((entropyBits - 28) / (45 - 28)) * 24);
    } else if (entropyBits < 65) {
        score = 50 + Math.round(((entropyBits - 45) / (65 - 45)) * 24);
    } else if (entropyBits < 85) {
        score = 75 + Math.round(((entropyBits - 65) / (85 - 65)) * 14);
    } else {
        score = Math.min(100, 90 + Math.round(((entropyBits - 85) / 35) * 10));
    }

    // Security guardrails on score
    if (length < 8) score = Math.min(score, 24);
    else if (length < 12) score = Math.min(score, 74);

    const varietiesCount = [lowercaseCount > 0, uppercaseCount > 0, digitCount > 0, symbolCount > 0].filter(Boolean).length;
    if (varietiesCount <= 1 && length < 16) score = Math.min(score, 45);

    let grade: PasswordStrengthData['grade'];
    if (score >= 90) grade = 'Very Strong';
    else if (score >= 75) grade = 'Strong';
    else if (score >= 50) grade = 'Moderate';
    else if (score >= 25) grade = 'Weak';
    else grade = 'Very Weak';

    // Crack time scenarios
    const scenariosConfig = [
        { scenario: 'Online Throttled', description: 'Rate-limited web login', rate: '100 guesses/sec', ratePerSec: 100 },
        { scenario: 'Online Fast', description: 'API without rate limiting', rate: '1,000 guesses/sec', ratePerSec: 1000 },
        { scenario: 'Offline Fast GPU', description: 'MD5/NTLM Hashcat cluster', rate: '100B hashes/sec', ratePerSec: 1e11 },
        { scenario: 'Offline Slow KDF', description: 'Argon2id / bcrypt KDF', rate: '10,000 hashes/sec', ratePerSec: 10000 },
    ];

    const crackTimes: CrackTimeScenario[] = scenariosConfig.map(cfg => {
        if (entropyBits <= 5) {
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: 'Instant (< 1s)', level: 'instant' };
        }
        const log10Seconds = (entropyBits - 1) * Math.LOG10E * Math.LN2 - Math.log10(cfg.ratePerSec);
        if (log10Seconds <= 0) {
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: 'Instant (< 1s)', level: 'instant' };
        }
        if (log10Seconds > 18) {
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: 'Centuries (> 1,000B yrs)', level: 'centuries' };
        }
        const seconds = Math.pow(10, log10Seconds);
        if (seconds < 60) {
            const s = Math.round(seconds);
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `${s} second${s === 1 ? '' : 's'}`, level: 'instant' };
        }
        if (seconds < 3600) {
            const m = Math.round(seconds / 60);
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `${m} minute${m === 1 ? '' : 's'}`, level: 'fast' };
        }
        if (seconds < 86400) {
            const h = Math.round(seconds / 3600);
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `${h} hour${h === 1 ? '' : 's'}`, level: 'fast' };
        }
        if (seconds < 31536000) {
            const d = Math.round(seconds / 86400);
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `${d} day${d === 1 ? '' : 's'}`, level: 'moderate' };
        }
        const years = seconds / 31536000;
        if (years < 100) {
            const y = Math.round(years);
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `${y} year${y === 1 ? '' : 's'}`, level: y < 5 ? 'moderate' : 'slow' };
        }
        if (years < 1000) {
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `Centuries (${Math.round(years)} yrs)`, level: 'centuries' };
        }
        if (years < 1e6) {
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `${(years / 1e3).toFixed(1)}k years`, level: 'centuries' };
        }
        if (years < 1e9) {
            return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `${(years / 1e6).toFixed(1)}M years`, level: 'centuries' };
        }
        return { scenario: cfg.scenario, description: cfg.description, rate: cfg.rate, timeDisplay: `${(years / 1e9).toFixed(1)}B years`, level: 'centuries' };
    });

    // Criteria Checklist
    const criteria: PasswordCriteriaItem[] = [
        {
            id: 'length-8',
            label: 'Minimum length (8+ chars)',
            met: length >= 8,
            description: 'Baseline defense against brute-force attacks',
        },
        {
            id: 'length-12',
            label: 'Standard length (12+ chars)',
            met: length >= 12,
            description: 'Recommended baseline for web accounts',
        },
        {
            id: 'length-16',
            label: 'Enterprise length (16+ chars)',
            met: length >= 16,
            description: 'High defense against offline GPU clusters',
        },
        {
            id: 'has-lower',
            label: 'Lowercase letters (a-z)',
            met: lowercaseCount > 0,
            description: 'Expands pool by 26 character variations',
        },
        {
            id: 'has-upper',
            label: 'Uppercase letters (A-Z)',
            met: uppercaseCount > 0,
            description: 'Expands pool by 26 character variations',
        },
        {
            id: 'has-digit',
            label: 'Numeric digits (0-9)',
            met: digitCount > 0,
            description: 'Expands pool by 10 numeric variations',
        },
        {
            id: 'has-symbol',
            label: 'Special symbols',
            met: symbolCount > 0,
            description: 'Adds punctuation and special symbols',
        },
        {
            id: 'no-repeat',
            label: 'No repetitive characters',
            met: repeatMatches.length === 0,
            description: 'No consecutive identical characters (3+)',
        },
        {
            id: 'no-sequence',
            label: 'No sequential patterns',
            met: sequenceCount === 0,
            description: 'No predictable runs (e.g., abc, 123, qwerty)',
        },
    ];

    // Warnings & Suggestions
    const warnings: string[] = [];
    const suggestions: string[] = [];

    if (length < 8) {
        warnings.push('Password length is below the minimum 8-character baseline.');
    }
    if (varietiesCount < 3) {
        warnings.push('Low character diversity increases vulnerability to dictionary masks.');
    }
    if (repeatMatches.length > 0) {
        warnings.push('Repeated consecutive characters degrade effective entropy.');
    }
    if (sequenceCount > 0) {
        warnings.push('Sequential runs or common keyboard walk patterns detected.');
    }

    if (length < 12) {
        suggestions.push('Expand password length to at least 12 to 16 characters.');
    }
    if (symbolCount === 0) {
        suggestions.push('Add special symbols (e.g. !@#$%) to maximize entropy.');
    }
    if (digitCount === 0) {
        suggestions.push('Incorporate numbers to broaden character space.');
    }
    if (lowercaseCount === 0 || uppercaseCount === 0) {
        suggestions.push('Combine both lowercase and uppercase letters.');
    }

    const data: PasswordStrengthData = {
        length,
        score,
        grade,
        entropyBits,
        poolSize,
        lowercaseCount,
        uppercaseCount,
        digitCount,
        symbolCount,
        criteria,
        crackTimes,
        warnings,
        suggestions,
    };

    // Build clean text output (dynamic \n\n separators)
    const lowerPct = ((lowercaseCount / Math.max(length, 1)) * 100).toFixed(1);
    const upperPct = ((uppercaseCount / Math.max(length, 1)) * 100).toFixed(1);
    const digitPct = ((digitCount / Math.max(length, 1)) * 100).toFixed(1);
    const symbolPct = ((symbolCount / Math.max(length, 1)) * 100).toFixed(1);

    const outputLines: string[] = [];
    const addSection = (title: string, lines: string[]) => {
        outputLines.push('');
        outputLines.push(title);
        lines.forEach(line => outputLines.push(line));
    };

    outputLines.push('PASSWORD STRENGTH AUDIT');

    addSection('SUMMARY', [
        `  Score:        ${score}/100`,
        `  Grade:        ${grade}`,
        `  Entropy:      ${entropyBits.toFixed(1)} bits`,
        `  Pool Size:    ${poolSize} characters`,
        `  Length:       ${length} characters`,
    ]);

    addSection('ESTIMATED CRACK TIMES', crackTimes.map(c => `  ${(c.scenario + ':').padEnd(28)} ${c.timeDisplay} (${c.rate})`));

    addSection('CHARACTER COMPOSITION', [
        `  Lowercase (a-z):  ${lowercaseCount} (${lowerPct}%)`,
        `  Uppercase (A-Z):  ${uppercaseCount} (${upperPct}%)`,
        `  Digits (0-9):     ${digitCount} (${digitPct}%)`,
        `  Symbols:          ${symbolCount} (${symbolPct}%)`,
    ]);

    addSection('SECURITY CRITERIA AUDIT', criteria.map(c => `  [${c.met ? 'PASS' : 'FAIL'}] ${c.label} - ${c.description}`));

    if (warnings.length > 0 || suggestions.length > 0) {
        const adviceLines: string[] = [];
        warnings.forEach(w => adviceLines.push(`  WARNING:    ${w}`));
        suggestions.forEach(s => adviceLines.push(`  SUGGESTION: ${s}`));
        addSection('ADVISORY & RECOMMENDATIONS', adviceLines);
    }

    outputLines.push('');

    return {
        output: outputLines.join('\n'),
        data,
    };
}
