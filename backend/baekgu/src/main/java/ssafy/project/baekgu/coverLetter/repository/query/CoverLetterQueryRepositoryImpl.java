package ssafy.project.baekgu.coverLetter.repository.query;

import static ssafy.project.baekgu.coverLetter.entity.QCoverLetter.coverLetter;
import static ssafy.project.baekgu.coverLetter.entity.QCoverLetterQuestion.coverLetterQuestion;
import static ssafy.project.baekgu.job.entity.QJobPosting.jobPosting;

import com.querydsl.core.Tuple;
import com.querydsl.core.types.Order;
import com.querydsl.core.types.OrderSpecifier;
import com.querydsl.core.types.dsl.BooleanExpression;
import com.querydsl.jpa.impl.JPAQuery;
import com.querydsl.jpa.impl.JPAQueryFactory;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;
import ssafy.project.baekgu.job.dto.response.SimpleJobPostingResponseDto;

@Repository
@RequiredArgsConstructor
public class CoverLetterQueryRepositoryImpl implements CoverLetterQueryRepository {

    private final JPAQueryFactory query;

    @Override
    public Page<CoverLetterResponseDto> findCoverLetterList(Long userId, String status, Pageable pageable) {

        BooleanExpression predicate = coverLetter.user.id.eq(userId)
            .and(statusEq(status));

        // ✅ totalElements는 "페이지와 무관"하게 항상 동일해야 하므로, content가 비어도 count는 계산해야 함
        Long total = query
            .select(coverLetter.count())
            .from(coverLetter)
            .where(predicate)
            .fetchOne();

        long totalElements = (total != null) ? total : 0L;

        // content 조회
        List<Tuple> results = fetchCoverLetterTuples(predicate, pageable);

        if (results.isEmpty()) {
            // ✅ 여기서 Page.empty() 반환하면 totalElements가 0이 되므로 금지!
            return new PageImpl<>(Collections.emptyList(), pageable, totalElements);
        }

        List<Long> coverLetterIds = extractCoverLetterIds(results);
        Map<Long, List<Long>> questionMap = fetchQuestionMap(coverLetterIds);

        List<CoverLetterResponseDto> content = results.stream()
            .map(t -> mapToDto(t, questionMap))
            .toList();

        return new PageImpl<>(content, pageable, totalElements);
    }

    private List<Tuple> fetchCoverLetterTuples(BooleanExpression predicate, Pageable pageable) {
        OrderSpecifier<?>[] orderSpecifiers = getOrderSpecifiers(pageable.getSort());

        return query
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
            .where(predicate)
            .orderBy(orderSpecifiers)
            .offset(pageable.getOffset())
            .limit(pageable.getPageSize())
            .fetch();
    }

    private List<Long> extractCoverLetterIds(List<Tuple> results) {
        return results.stream()
            .map(t -> t.get(coverLetter.id))
            .distinct()
            .toList();
    }

    private Map<Long, List<Long>> fetchQuestionMap(List<Long> coverLetterIds) {
        List<Tuple> tuples = query
            .select(coverLetterQuestion.coverLetter.id, coverLetterQuestion.id)
            .from(coverLetterQuestion)
            .where(coverLetterQuestion.coverLetter.id.in(coverLetterIds))
            .fetch();

        return tuples.stream()
            .collect(Collectors.groupingBy(
                t -> t.get(coverLetterQuestion.coverLetter.id),
                Collectors.mapping(t -> t.get(coverLetterQuestion.id), Collectors.toList())
            ));
    }

    private CoverLetterResponseDto mapToDto(Tuple t, Map<Long, List<Long>> questionMap) {
        Long clId = t.get(coverLetter.id);
        Long jpId = t.get(jobPosting.id);

        List<Long> questions = questionMap.getOrDefault(clId, Collections.emptyList());

        SimpleJobPostingResponseDto jobDto = new SimpleJobPostingResponseDto(
            jpId,
            t.get(jobPosting.companyName),
            t.get(jobPosting.jobRole),
            t.get(jobPosting.employmentEndDate),
            questions
        );

        return new CoverLetterResponseDto(
            clId,
            t.get(coverLetter.coverLetterName),
            t.get(coverLetter.jobPostingCreatedAt),
            t.get(coverLetter.jobPostingModifiedAt),
            String.valueOf(t.get(coverLetter.coverLetterStatus)),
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
            throw new CustomException("잘못된 자소서 상태입니다.", ErrorCode.INVALID_PARAMETER);
        }
    }

    // ✅ sort 여러 개 들어와도 대응 가능하게 OrderSpecifier 배열로 반환
    private OrderSpecifier<?>[] getOrderSpecifiers(Sort sort) {
        if (sort == null || sort.isUnsorted()) {
            return new OrderSpecifier<?>[]{ new OrderSpecifier<>(Order.ASC, jobPosting.employmentEndDate) };
        }

        List<OrderSpecifier<?>> specifiers = new ArrayList<>();
        for (Sort.Order order : sort) {
            Order direction = order.isAscending() ? Order.ASC : Order.DESC;
            specifiers.add(toOrderSpecifier(order.getProperty(), direction));
        }

        // 정렬 키가 아예 매칭 안 된 경우 대비 (안전장치)
        if (specifiers.isEmpty()) {
            specifiers.add(new OrderSpecifier<>(Order.ASC, jobPosting.employmentEndDate));
        }

        return specifiers.toArray(new OrderSpecifier<?>[0]);
    }

    private OrderSpecifier<?> toOrderSpecifier(String property, Order direction) {
        return switch (property) {
            case "endDateAt" -> new OrderSpecifier<>(direction, jobPosting.employmentEndDate);
            case "modifiedAt" -> new OrderSpecifier<>(direction, coverLetter.jobPostingModifiedAt);
            case "createdAt" -> new OrderSpecifier<>(direction, coverLetter.jobPostingCreatedAt);
            default -> new OrderSpecifier<>(Order.ASC, jobPosting.employmentEndDate);
        };
    }
}
