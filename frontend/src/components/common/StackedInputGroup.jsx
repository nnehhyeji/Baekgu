import React from 'react';

// 자식 컴포넌트(`InputGroup`)들을 감싸서, 순서에 따라 스타일을 주입하는 래퍼 컴포넌트
const StackedInputGroup = ({ children, className = '' }) => {
    // 유효한 React 엘리먼트만 필터링
    const validChildren = React.Children.toArray(children).filter(React.isValidElement);
    const count = validChildren.length;

    return (
        <div className={`flex flex-col w-full ${className}`}>
            {validChildren.map((child, index) => {
                // 위치에 따른 추가 스타일 결정
                let positionClasses = 'focus:z-10 relative';

                if (count === 1) {
                    // 하나뿐이면 기본 스타일 유지 (둥근 모서리 유지)
                    positionClasses += '';
                } else if (index === 0) {
                    // 첫 번째: 아래쪽 모서리만 직각
                    positionClasses += ' rounded-b-none';
                } else if (index === count - 1) {
                    // 마지막: 위쪽 모서리만 직각 + 위쪽 테두리 겹침 방지 (-mt-px)
                    positionClasses += ' rounded-t-none -mt-px';
                } else {
                    // 중간: 위/아래 모서리 직각 + 위쪽 테두리 겹침 방지
                    positionClasses += ' rounded-none -mt-px';
                }

                // 기존 className과 병합 (tailwind-merge 등이 없으므로 문자열 접합 사용)
                // child.props.className이 있을 수 있으므로 뒤에 붙여서 오버라이딩 가능하게 함
                // 하지만 InputGroup 내부 구현상 className prop이 tailwind 클래스로 들어감.
                const newClassName = `${child.props.className || ''} ${positionClasses}`;

                return React.cloneElement(child, {
                    className: newClassName,
                    key: index // key prop 추가
                });
            })}
        </div>
    );
};

export default StackedInputGroup;
