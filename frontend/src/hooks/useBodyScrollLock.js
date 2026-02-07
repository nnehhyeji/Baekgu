import { useEffect } from 'react';

const useBodyScrollLock = (isLocked) => {
    useEffect(() => {
        if (isLocked) {
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = 'unset';
            };
        }
    }, [isLocked]);
};

export default useBodyScrollLock;
