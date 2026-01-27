import React from 'react';

const InputGroup = ({
    label,
    type = 'text',
    placeholder = '',
    value,
    onChange,
    name,
    buttonText,
    onButtonClick,
    helperText,
    errorMessage,
    required = false,
    readOnly = false,
    className = '',
    // 'noBorder' 커스텀 prop 제거 (표준 재사용성 유지를 위함)
    inlineLabel = '',
    buttonClassName = '',
    autoComplete,
    showPasswordToggle = true
}) => {
    const [showPassword, setShowPassword] = React.useState(false);
    const isPasswordType = type === 'password';
    const inputType = isPasswordType ? (showPassword ? 'text' : 'password') : type;

    return (
        <div className={`flex flex-col gap-1.5 w-full`}>
            {/* 라벨 (상단) - 인라인 라벨이 없을 때만 렌더링 */}
            {label && !inlineLabel && (
                <div className="mb-1.5">
                    {/* 라벨이 문자열인지 엘리먼트인지 체크 */}
                    {typeof label === 'string' ? (
                        <label className="text-sm font-bold text-gray-800 flex items-center gap-0.5">
                            {label}
                            {required && <span className="text-blue-500">•</span>}
                        </label>
                    ) : (
                        label // React 엘리먼트(타이머 등)인 경우 직접 렌더링
                    )}
                </div>
            )}

            {/* 인풋 필드 래퍼 */}
            <div className={`flex gap-2 w-full relative items-center`}>
                <input
                    type={inputType}
                    name={name}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    readOnly={readOnly}
                    autoComplete={autoComplete}
                    className={`
                        flex-1 px-4 py-3 rounded-none border text-sm outline-none transition-colors
                        ${errorMessage ? 'border-red-500 bg-red-50' : 'border-[#C7C7C7] focus:border-[#9FAA7C]'}
                        ${readOnly ? 'bg-gray-50 text-[#A5A5A5]' : 'bg-white text-gray-800'}
                        ${isPasswordType ? 'pr-10' : ''}
                        ${buttonText ? 'pr-24' : ''}
                        ${inlineLabel ? 'pl-36' : ''} 
                        ${className} 
                    `}
                />

                {/* 인라인 라벨 - 내부적으로는 absolute 포지셔닝으로 배치됨 */}
                {inlineLabel && (
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A5A5A5] text-sm whitespace-nowrap pointer-events-none z-20">
                        {inlineLabel}
                    </div>
                )}

                {/* 비밀번호 보기/숨기기 버튼 */}
                {isPasswordType && showPasswordToggle && (
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-gray-600 focus:outline-none z-20"
                    >
                        {showPassword ? (
                            // 눈 아이콘 (보임) - 사용자 요청으로 변경됨
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        ) : (
                            // Eye Off Icon (Hidden)
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                            </svg>
                        )}
                    </button>
                )}

                {/* 우측 버튼 (인증번호 받기 등) */}
                {buttonText && (
                    <button
                        type="button"
                        onClick={onButtonClick}
                        className={`absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-colors z-20 ${buttonClassName || "text-white bg-[#9FAA7C] hover:bg-[#8F996F]"
                            }`}
                    >
                        {buttonText}
                    </button>
                )}
            </div>

            {/* Messages */}
            {errorMessage && typeof errorMessage === 'string' && <p className="text-[10px] text-red-500 mt-0.5">{errorMessage}</p>}
            {!errorMessage && helperText && <p className="text-[10px] text-[#A5A5A5] mt-0.5">{helperText}</p>}
        </div>
    );
};

export default InputGroup;