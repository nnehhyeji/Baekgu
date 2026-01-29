package ssafy.project.baekgu.chat.repository.query;

import com.querydsl.core.types.Projections;
import com.querydsl.jpa.JPAExpressions;
import com.querydsl.jpa.impl.JPAQueryFactory;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.chat.dto.response.ChatRoomResponseDto;
import ssafy.project.baekgu.chat.dto.response.JobPostingDto;
import ssafy.project.baekgu.chat.dto.response.LastMessageDto;
import ssafy.project.baekgu.chat.entity.QChatMember;
import ssafy.project.baekgu.chat.entity.QChatMessage;
import ssafy.project.baekgu.chat.entity.QChatRoom;
import ssafy.project.baekgu.job.entity.QJobPosting;

@Repository
@RequiredArgsConstructor
public class ChatRoomQueryRepositoryImpl implements ChatRoomQueryRepository {

    private final JPAQueryFactory query;

    @Override
    public List<ChatRoomResponseDto> findMyChatRooms(Long userId) {

        QChatRoom chatRoom = QChatRoom.chatRoom;
        QChatMember me = new QChatMember("me");          // 내 멤버십 row
        QChatMember member = QChatMember.chatMember;    // 멤버 카운트용
        QChatMessage chatMessage = QChatMessage.chatMessage;
        QChatMessage lastMsg = new QChatMessage("lastMsg"); // 마지막 메시지 조인용 별칭
        QJobPosting jobPosting = QJobPosting.jobPosting;

        return query
            .select(Projections.constructor(
                ChatRoomResponseDto.class,
                chatRoom.id,                      // Long
                member.id.countDistinct(),        // Long
                me.unreadCount,                   // Long
                Projections.constructor(
                    JobPostingDto.class,
                    jobPosting.id,
                    jobPosting.companyName,
                    jobPosting.companyImage,
                    jobPosting.jobTitle
                ),
                Projections.constructor(
                    LastMessageDto.class,
                    lastMsg.id,
                    lastMsg.content,
                    lastMsg.createdAt
                )
            ))
            .from(chatRoom)

            // ✅ "내가 참여중인 방"만 뽑기 (필터의 기준)
            .join(me).on(
                me.chatRoom.id.eq(chatRoom.id)
                    .and(me.user.id.eq(userId))
                    .and(me.isParticipated.isTrue())
            )

            // ✅ 공고 정보
            .join(jobPosting).on(jobPosting.id.eq(chatRoom.jobPosting.id))

            // ✅ memberCount (참여중인 멤버 수)
            .join(member).on(
                member.chatRoom.id.eq(chatRoom.id)
                    .and(member.isParticipated.isTrue())
            )

            // ✅ lastMessage: (방별 max(message.id))를 찾아서 그 row를 조인
            .leftJoin(lastMsg).on(
                lastMsg.id.eq(
                    JPAExpressions
                        .select(chatMessage.id.max())
                        .from(chatMessage)
                        .where(chatMessage.chatRoom.id.eq(chatRoom.id))
                )
            )

            .groupBy(
                chatRoom.id,
                me.unreadCount,
                jobPosting.id,
                jobPosting.companyName,
                jobPosting.companyImage,
                jobPosting.jobTitle,
                lastMsg.id,
                lastMsg.content,
                lastMsg.createdAt
            )

            // 최근 메시지 기준 정렬(없으면 방 id)
            .orderBy(lastMsg.createdAt.desc().nullsLast(), chatRoom.id.desc())
            .fetch();
    }


}
