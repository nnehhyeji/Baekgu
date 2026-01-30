package ssafy.project.baekgu.coverLetter.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.chat.entity.ChatMember;
import ssafy.project.baekgu.coverLetter.entity.CoverLetter;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;
import ssafy.project.baekgu.coverLetter.repository.query.CoverLetterQueryRepository;

public interface CoverLetterRepository extends JpaRepository<CoverLetter, Long>,
    CoverLetterQueryRepository {

    long countByUserIdAndCoverLetterStatus(Long userId, CoverLetterStatus status);

}
