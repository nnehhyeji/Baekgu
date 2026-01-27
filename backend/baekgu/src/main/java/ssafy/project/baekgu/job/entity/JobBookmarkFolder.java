package ssafy.project.baekgu.job.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import ssafy.project.baekgu.user.entity.User;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "job_bookmark_folder")
public class JobBookmarkFolder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotNull
    @Column(name = "folder_name")
    private String folderName;

    //       -> 아니면 차라리 그냥 db단에서 casecade 걸어도 ㄱㅊ을듯
//    @Builder.Default // -> 가급적이면 해당 코드는 안쓰면 좋다고 생각이 듦, 하지만 북마크 폴더가 사라질떄 북마크 공고들도 해당 폴더에서 삭제되어야해서 넣어야할지 고민
//    @OneToMany(mappedBy = "jobBookmarkFolder", cascade = CascadeType.ALL, orphanRemoval = true)
//    private List<JobBookmark> bookmarks = new ArrayList<>();
//
    public void updateFolderName(String folderName) {
        this.folderName = folderName;
    }

}
