package ssafy.project.baekgu.coverLetter.repository.query;

import static ssafy.project.baekgu.coverLetter.entity.QCoverLetter.coverLetter;
import static ssafy.project.baekgu.coverLetter.entity.QCoverLetterQuestion.coverLetterQuestion;
import static ssafy.project.baekgu.job.entity.QJobPosting.jobPosting;

import com.querydsl.core.Tuple;
import com.querydsl.core.types.Order;
import com.querydsl.core.types.OrderSpecifier;
import com.querydsl.core.types.dsl.BooleanExpression;
import com.querydsl.jpa.impl.JPAQueryFactory;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.support.PageableExecutionUtils;
import org.springframework.stereotype.Repository;
import com.querydsl.jpa.impl.JPAQuery;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;
import ssafy.project.baekgu.job.dto.response.SimpleJobPostingResponseDto;

@Repository
@RequiredArgsConstructor
public class CoverLetterQueryRepositoryImpl implements CoverLetterQueryRepository {

    private final JPAQueryFactory query;

    @Override
    public Page<CoverLetterResponseDto> findCoverLetterList(Long userId, String status, Pageable pageable) {

        // 1. Fetch CoverLetters and JobPosting info as flat Tuples
        List<Tuple> results = query
            .select(
                coverLetter.id,
                coverLetter.coverLetterName,
                coverLetter.jobPostingCreatedAt,
                coverLetter.jobPostingModifiedAt,
                coverLetter.coverLetterStatus,
                jobPosting.id,
                jobPosting.companyName,
                jobPosting.jobRole,
                jobPosting.employmentEndDate
            )
            .from(coverLetter)
            .join(coverLetter.jobPosting, jobPosting)
            .where(
                coverLetter.user.id.eq(userId),
                statusEq(status)
            )
            .orderBy(getOrderSpecifier(pageable.getSort()))
            .offset(pageable.getOffset())
            .limit(pageable.getPageSize())
            .fetch();

        JPAQuery<Long> countQuery = query
            .select(coverLetter.count())
            .from(coverLetter)
            .where(
                coverLetter.user.id.eq(userId),
                statusEq(status)
            );

        if (results.isEmpty()) {
            return Page.empty(pageable);
        }

        // 2. Fetch Questions based on CoverLetter IDs
        List<Long> coverLetterIds = results.stream()
            .map(t -> t.get(coverLetter.id))
            .distinct()
            .toList();

        Map<Long, List<Long>> questionMap = fetchQuestionMap(coverLetterIds);

        // 3. Map Tuples to DTOs
        List<CoverLetterResponseDto> content = results.stream()
            .map(t -> mapToDto(t, questionMap))
            .toList();

        return PageableExecutionUtils.getPage(content, pageable, countQuery::fetchOne);
    }

    private Map<Long, List<Long>> fetchQuestionMap(List<Long> coverLetterIds) {
        List<Tuple> questionTuples = query
            .select(coverLetterQuestion.coverLetter.id, coverLetterQuestion.id)
            .from(coverLetterQuestion)
            .where(coverLetterQuestion.coverLetter.id.in(coverLetterIds))
            .fetch();

        return questionTuples.stream()
            .collect(Collectors.groupingBy(
                t -> t.get(coverLetterQuestion.coverLetter.id),
                Collectors.mapping(t -> t.get(coverLetterQuestion.id), Collectors.toList())
            ));
    }

    private CoverLetterResponseDto mapToDto(Tuple t, Map<Long, List<Long>> questionMap) {
        Long clId = t.get(coverLetter.id);
        Long jpId = t.get(jobPosting.id);
        List<Long> questions = questionMap.getOrDefault(clId, new ArrayList<>());

        SimpleJobPostingResponseDto jobDto = new SimpleJobPostingResponseDto(
            jpId,
            t.get(jobPosting.companyName),
            t.get(jobPosting.jobRole),
            t.get(jobPosting.employmentEndDate),
            questions
        );

        return new CoverLetterResponseDto(
            t.get(coverLetter.id),
            t.get(coverLetter.coverLetterName),
            t.get(coverLetter.jobPostingCreatedAt),
            t.get(coverLetter.jobPostingModifiedAt),
            t.get(coverLetter.coverLetterStatus).toString(),
            jobDto
        );
    }

    private BooleanExpression statusEq(String status) {
        if (status == null || status.isBlank() || status.equals("전체")) {
            return null;
        }
        try {
            return coverLetter.coverLetterStatus.eq(CoverLetterStatus.valueOf(status));
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private OrderSpecifier<?> getOrderSpecifier(Sort sort) {
        for (Sort.Order order : sort) {
            Order direction = order.isAscending() ? Order.ASC : Order.DESC;
            switch (order.getProperty()) {
                case "endDateAt":
                    return new OrderSpecifier<>(direction, jobPosting.employmentEndDate);
                case "modifiedAt":
                    return new OrderSpecifier<>(direction, coverLetter.jobPostingModifiedAt);
                case "createdAt":
                    return new OrderSpecifier<>(direction, coverLetter.jobPostingCreatedAt);
            }
        }
        return new OrderSpecifier<>(Order.ASC, jobPosting.employmentEndDate);
    }
}
