package ssafy.project.baekgu.job.dto.condition;

import ssafy.project.baekgu.job.entity.CareerType;
import ssafy.project.baekgu.job.entity.CompanyType;
import ssafy.project.baekgu.job.entity.EmploymentType;

public record JobPostingSearchCond(
    Long userId,
    String keyword,
    EmploymentType employmentType,
    CompanyType companyType,
    CareerType careerType,
    boolean excludeEndDate
) {
}
