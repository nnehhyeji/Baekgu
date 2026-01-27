package ssafy.project.baekgu.job.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record JobPostingListResponseDto(List<JobPostingResponseDto> jobPostingResponseDtos) {

    public static JobPostingListResponseDto from(List<JobPostingResponseDto> jobPostingResponseDtos) {
        return new JobPostingListResponseDto(jobPostingResponseDtos);
    }
}
