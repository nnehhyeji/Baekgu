package ssafy.project.baekgu.coverLetter.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.coverLetter.entity.CoverLetter;
import ssafy.project.baekgu.coverLetter.entity.PostingQuestionVersion;

public interface PostingQuestionVersionRepository extends JpaRepository<PostingQuestionVersion, Long> {
}
