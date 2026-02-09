package ssafy.project.baekgu.ai.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import ssafy.project.baekgu.ai.entity.CustomUserReportAnalysisStatus;

import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnalysisCallbackDto {
    private Long reportId;        // 업데이트할 리포트 PK
    private int progress;         // 진행률 (0~100)
    private CustomUserReportAnalysisStatus buildStatus; // PROCESSING, COMPLETED, FAILED 등

    private String targetRoles;
//    private List<String> coreSkills;
//    private List<String> projectExperienceSummary;
//    private List<String> strengthKeywords;
//    private List<String> collaborationSkills;
    private String userIdentity;
    private Long analysisId1;
    private Long analysisId2;
    private Long analysisId3;

}
