package ssafy.project.baekgu.coverLetter.dto.response;

public record CoverLetterNameUpdateResponseDto(
    String name
) {

    public static CoverLetterNameUpdateResponseDto from(String name) {
        return new CoverLetterNameUpdateResponseDto(name);
    }
}
