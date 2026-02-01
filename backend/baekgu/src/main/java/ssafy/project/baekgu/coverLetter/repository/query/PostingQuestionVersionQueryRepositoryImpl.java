package ssafy.project.baekgu.coverLetter.repository.query;

import static ssafy.project.baekgu.ai.entity.QGithubRepository.githubRepository;
import static ssafy.project.baekgu.coverLetter.entity.QCoverLetterQuestion.coverLetterQuestion;
import static ssafy.project.baekgu.coverLetter.entity.QPostingQuestionVersion.postingQuestionVersion;

import com.querydsl.core.types.Projections;
import com.querydsl.jpa.impl.JPAQueryFactory;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionDetailResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.QuestionDetailResponseDto;

@Repository
@RequiredArgsConstructor
public class PostingQuestionVersionQueryRepositoryImpl implements PostingQuestionVersionQueryRepository {

    private final JPAQueryFactory queryFactory;

    @Override
    public Optional<AnswerVersionDetailResponseDto> findAnswerVersionDetail(Long questionId, Long versionId) {
        return Optional.ofNullable(
            queryFactory
                .select(Projections.constructor(AnswerVersionDetailResponseDto.class,
                    Projections.constructor(QuestionDetailResponseDto.class,
                        coverLetterQuestion.id,
                        coverLetterQuestion.questionNumber,
                        coverLetterQuestion.questionText,
                        coverLetterQuestion.maxChars
                    ),
                    githubRepository.id,
                    githubRepository.repoFullName,
                    postingQuestionVersion.versionName,
                    postingQuestionVersion.questionContent,
                    postingQuestionVersion.appealPoints,
                    postingQuestionVersion.currentChars,
                    postingQuestionVersion.createdAt,
                    postingQuestionVersion.modifiedAt
                ))
                .from(postingQuestionVersion)
                .join(postingQuestionVersion.coverLetterQuestion, coverLetterQuestion)
                .leftJoin(githubRepository).on(postingQuestionVersion.gitRepo.eq(githubRepository.id))
                .where(
                    postingQuestionVersion.id.eq(versionId),
                    postingQuestionVersion.coverLetterQuestion.id.eq(questionId)
                )
                .fetchOne()
        );
    }
}
