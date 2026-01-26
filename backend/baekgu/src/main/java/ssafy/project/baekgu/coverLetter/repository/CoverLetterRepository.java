package ssafy.project.baekgu.coverLetter.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.chat.entity.ChatMember;
import ssafy.project.baekgu.coverLetter.entity.CoverLetter;

public interface CoverLetterRepository extends JpaRepository<CoverLetter, Long> {
}
