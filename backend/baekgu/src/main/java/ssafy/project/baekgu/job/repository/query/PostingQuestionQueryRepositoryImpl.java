package ssafy.project.baekgu.job.repository.query;

import static ssafy.project.baekgu.job.entity.QPostingQuestion.postingQuestion;

import com.querydsl.jpa.impl.JPAQueryFactory;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.job.entity.PostingQuestion;

@Repository
@RequiredArgsConstructor
public class PostingQuestionQueryRepositoryImpl implements PostingQuestionQueryRepository {

    private final JPAQueryFactory query;

    @Override
    public List<PostingQuestion> findByJobPostingId(Long jobPostingId) {
        return query
            .selectFrom(postingQuestion)
            .where(postingQuestion.jobPosting.id.eq(jobPostingId))
            .orderBy(postingQuestion.id.asc()) // 문항 번호 없으니 id 기준으로 순서 부여
            .fetch();
    }
}
