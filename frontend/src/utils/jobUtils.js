// Enum -> 한글 변환 맵
export const COMPANY_TYPE_MAP = {
    'LARGE_ENTERPRISE': '대기업',
    'MID_SIZED_COMPANY': '중견기업',
    'PUBLIC_INSTITUTION': '공공기관',
    'OTHER': '기타'
};

export const RECRUIT_TYPE_MAP = {
    'ENTRY_LEVEL': '신입',
    'EXPERIENCED': '경력',
    'CONTRACT': '계약직',
    'INTERN': '인턴',
    'TRAINING': '교육'
};

export const EMPLOYMENT_TYPE_MAP = {
    'UNTIL_FILLED': '상시채용',
    'DATE': '마감일지정'
};

// 한글 -> Enum 변환 맵 (필터용)
export const REVERSE_COMPANY_TYPE_MAP = {
    '대기업': 'LARGE_ENTERPRISE',
    '중견기업': 'MID_SIZED_COMPANY',
    '공공기관': 'PUBLIC_INSTITUTION',
    '기타': 'OTHER'
};

export const REVERSE_RECRUIT_TYPE_MAP = {
    '신입': 'ENTRY_LEVEL',
    '경력': 'EXPERIENCED',
    '계약직': 'CONTRACT',
    '인턴': 'INTERN',
    '교육': 'TRAINING'
};

/**
 * 기업 형태 Enum을 한글로 변환
 * @param {string} type - ex: 'LARGE_ENTERPRISE'
 * @returns {string} - ex: '대기업'
 */
export const convertCompanyType = (type) => {
    if (!type) return '';
    return COMPANY_TYPE_MAP[type] || type;
};

/**
 * 채용 형태(경력 구분) Enum을 한글로 변환
 * @param {string} type - ex: 'ENTRY_LEVEL'
 * @returns {string} - ex: '신입'
 */
export const convertCareerType = (type) => {
    if (!type) return '';
    return RECRUIT_TYPE_MAP[type] || type;
};

/**
 * 모집 유형 Enum을 한글로 변환
 * @param {string} type - ex: 'UNTIL_FILLED'
 * @returns {string} - ex: '상시채용'
 */
export const convertEmploymentType = (type) => {
    if (!type) return '';
    return EMPLOYMENT_TYPE_MAP[type] || type;
};

/**
 * 필터용: 한글 -> 기업형태 Enum 변환
 */
export const convertToCompanyTypeEnum = (val) => {
    return REVERSE_COMPANY_TYPE_MAP[val] || undefined;
};

/**
 * 필터용: 한글 -> 채용형태(경력) Enum 변환
 */
export const convertToRecruitTypeEnum = (val) => {
    return REVERSE_RECRUIT_TYPE_MAP[val] || undefined;
};
