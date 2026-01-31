package ssafy.project.baekgu.job.repository.query;


import static ssafy.project.baekgu.chat.entity.QChatMember.chatMember;
import static ssafy.project.baekgu.chat.entity.QChatRoom.chatRoom;
import static ssafy.project.baekgu.job.entity.QJobBookmark.jobBookmark;
import static ssafy.project.baekgu.job.entity.QJobBookmarkFolder.jobBookmarkFolder;
import static ssafy.project.baekgu.job.entity.QJobPosting.jobPosting;

import com.querydsl.core.types.Expression;
import com.querydsl.core.types.Projections;
import com.querydsl.core.types.dsl.BooleanExpression;
import com.querydsl.core.types.dsl.Expressions;
import com.querydsl.jpa.JPAExpressions;
import com.querydsl.jpa.impl.JPAQueryFactory;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.job.dto.condition.JobPostingSearchCond;
import ssafy.project.baekgu.job.dto.response.JobPostingResponseDto;
import ssafy.project.baekgu.job.entity.CareerType;
import ssafy.project.baekgu.job.entity.CompanyType;
import ssafy.project.baekgu.job.entity.EmploymentType;

@Repository
@RequiredArgsConstructor
public class JobPostingQueryRepositoryImpl implements JobPostingQueryRepository {

    private final JPAQueryFactory query;

    @Override
    public List<JobPostingResponseDto> searchJobPosting(JobPostingSearchCond cond) {

        Long userId = cond.userId();

        Expression<Boolean> isBookmarkedExpr =
            (userId == null)
                ? Expressions.constant(false)
                : JPAExpressions
                    .selectOne()
                    .from(jobBookmark)
                    .join(jobBookmark.jobBookmarkFolder, jobBookmarkFolder)
                    .where(
                        jobBookmark.jobPosting.id.eq(jobPosting.id),
                        jobBookmarkFolder.user.id.eq(userId)
                    )
                    .exists();

        Expression<Boolean> isChatJoinedExpr =
            (userId == null)
                ? Expressions.constant(false)
                : JPAExpressions
                    .selectOne()
                    .from(chatMember)
                    .join(chatMember.chatRoom, chatRoom)
                    .where(
                        chatMember.user.id.eq(userId),
                        chatRoom.jobPosting.id.eq(jobPosting.id),          // 공고 매칭
                        chatMember.isParticipated.isTrue()                 // 참여중만
                    )
                    .exists();


        return query
            .select(Projections.constructor(
                JobPostingResponseDto.class,
                jobPosting.id,
                jobPosting.companyName,
                jobPosting.companyImage,
                jobPosting.jobRole,
                jobPosting.recruitTitle,
                jobPosting.companyType,
                jobPosting.careerType,
                jobPosting.careerSiteUrl,
                jobPosting.recruitImage,
                jobPosting.employmentType,
                jobPosting.employmentStartDate,
                jobPosting.employmentEndDate,
                jobPosting.companyAnalysis,
                jobPosting.viewCount,
                jobBookmark.id.countDistinct(),
                isBookmarkedExpr,
                isChatJoinedExpr,
                jobPosting.recentTrend,
                Expressions.nullExpression(Long.class)
            ))
            .from(jobPosting)
            .leftJoin(jobBookmark).on(jobBookmark.jobPosting.id.eq(jobPosting.id))
            .where(
                keywordCondition(cond.keyword()),
                companyTypeEq(cond.companyType()),
                employmentTypeEq(cond.employmentType()),
                careerTypeEq(cond.careerType()),
                excludeEnded(cond.excludeEndDate())
            )
            .groupBy(jobPosting.id)
            .fetch();
    }

    private BooleanExpression keywordCondition(String keyword) {
        if (keyword == null || keyword.isBlank()) return null;

        return jobPosting.companyName.containsIgnoreCase(keyword)
            .or(jobPosting.recruitTitle.containsIgnoreCase(keyword))
            .or(jobPosting.jobRole.containsIgnoreCase(keyword));
    }


    private BooleanExpression companyTypeEq(CompanyType companyType) {
        return companyType == null ? null : jobPosting.companyType.eq(companyType);
    }

    private BooleanExpression employmentTypeEq(EmploymentType employmentType) {
        return employmentType == null ? null : jobPosting.employmentType.eq(employmentType);
    }

    private BooleanExpression careerTypeEq(CareerType careerType) {
        return careerType == null ? null : jobPosting.careerType.eq(careerType);
    }

    private BooleanExpression excludeEnded(Boolean excludeEndDate) {
        // default = true
        if (excludeEndDate == null || excludeEndDate) {
            return jobPosting.employmentEndDate.goe(LocalDateTime.now());
        }
        // false면 조건 안 걸음 (마감 공고 포함)
        return null;
    }


}
