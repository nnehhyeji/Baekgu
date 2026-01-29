package ssafy.project.baekgu.chat.dto.response;

public record JobPostingDto(
    Long jobPostingId,
    String companyName,
    String companyImage,
    String jobTitle
) {

}
