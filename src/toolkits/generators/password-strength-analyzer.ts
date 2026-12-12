/**
 * Password Strength Analyzer
 * Computes character pool size, Shannon-style entropy with pattern penalties,
 * a 0-100 score/grade, criteria checklist, warnings, and suggestions.
 */

import { PasswordStrengthData, PasswordCriteriaItem } from './password-strength-dashboard';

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
            warnings: ['No password entered.'],
            suggestions: ['Enter a password to inspect complexity, entropy, and crack resistance.'],
        };

        return { output: '', data: emptyData };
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

    const repeatMatches = pwd.match(/(.)\1{2,}/gi) || [];
    const repeatPenalty = repeatMatches.reduce((acc, match) => acc + (match.length * 2.5), 0);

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

    const rawEntropy = length * (Math.log2(poolSize) || 1);
    let effectiveEntropy = rawEntropy * Math.pow(uniquenessRatio, 0.35);
    effectiveEntropy = Math.max(0, effectiveEntropy - (repeatPenalty + sequenceCount * 3.5));
    const entropyBits = Math.round(effectiveEntropy * 10) / 10;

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

    const criteria: PasswordCriteriaItem[] = [
        { id: 'length-8', label: 'Minimum length (8+ chars)', met: length >= 8, description: 'Baseline defense against brute-force attacks' },
        { id: 'length-12', label: 'Standard length (12+ chars)', met: length >= 12, description: 'Recommended baseline for web accounts' },
        { id: 'length-16', label: 'Enterprise length (16+ chars)', met: length >= 16, description: 'High defense against offline GPU clusters' },
        { id: 'has-lower', label: 'Lowercase letters (a-z)', met: lowercaseCount > 0, description: 'Expands pool by 26 character variations' },
        { id: 'has-upper', label: 'Uppercase letters (A-Z)', met: uppercaseCount > 0, description: 'Expands pool by 26 character variations' },
        { id: 'has-digit', label: 'Numeric digits (0-9)', met: digitCount > 0, description: 'Expands pool by 10 numeric variations' },
        { id: 'has-symbol', label: 'Special symbols', met: symbolCount > 0, description: 'Adds punctuation and special symbols' },
        { id: 'no-repeat', label: 'No repetitive characters', met: repeatMatches.length === 0, description: 'No consecutive identical characters (3+)' },
        { id: 'no-sequence', label: 'No sequential patterns', met: sequenceCount === 0, description: 'No predictable runs (e.g., abc, 123, qwerty)' },
    ];

    const warnings: string[] = [];
    const suggestions: string[] = [];

    if (length < 8) warnings.push('Password length is below the minimum 8-character baseline.');
    if (varietiesCount < 3) warnings.push('Low character diversity increases vulnerability to dictionary masks.');
    if (repeatMatches.length > 0) warnings.push('Repeated consecutive characters degrade effective entropy.');
    if (sequenceCount > 0) warnings.push('Sequential runs or common keyboard walk patterns detected.');

    if (length < 12) suggestions.push('Expand password length to at least 12 to 16 characters.');
    if (symbolCount === 0) suggestions.push('Add special symbols (e.g. !@#$%) to maximize entropy.');
    if (digitCount === 0) suggestions.push('Incorporate numbers to broaden character space.');
    if (lowercaseCount === 0 || uppercaseCount === 0) suggestions.push('Combine both lowercase and uppercase letters.');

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
        warnings,
        suggestions,
    };

    return { output: '', data };
}
