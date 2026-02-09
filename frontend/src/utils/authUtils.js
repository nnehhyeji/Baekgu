/**
 * Authorization 헤더에서 새 토큰을 추출하고 갱신 여부를 결정하는 유틸리티
 * @param {string} headerToken - 응답 헤더의 Authorization 값
 * @param {string} currentToken - 현재 저장된 Access Token
 * @returns {string|null} - 갱신할 새 토큰 값 (갱신 불필요 시 null)
 */
export const getNewTokenIfValid = (headerToken, currentToken) => {
    if (!headerToken) return null;

    // 1. Bearer 접두사 제거
    const newTokenValue = headerToken.startsWith('Bearer ')
        ? headerToken.slice(7)
        : headerToken;

    // 2. 현재 토큰과 다를 경우에만 반환
    if (newTokenValue !== currentToken) {
        return newTokenValue;
    }

    return null;
};
