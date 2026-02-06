package ssafy.project.baekgu.user.service.impl;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import ssafy.project.baekgu.ai.repository.CustomUserReportRepository;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.common.utils.S3Service;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;
import ssafy.project.baekgu.coverLetter.repository.CoverLetterRepository;
import ssafy.project.baekgu.job.entity.JobBookmarkFolder;
import ssafy.project.baekgu.job.repository.JobBookmarkFolderRepository;
import ssafy.project.baekgu.job.repository.JobBookmarkRepository;
import ssafy.project.baekgu.payment.entity.UserCredit;
import ssafy.project.baekgu.payment.repository.UserCreditRepository;
import ssafy.project.baekgu.user.dto.request.*;
import ssafy.project.baekgu.user.dto.response.*;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.entity.UserRole;
import ssafy.project.baekgu.user.repository.BlackListUserRepository;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;
import ssafy.project.baekgu.user.service.UserService;

import java.time.Duration;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private static final String AUTH_CODE_PREFIX = "email_code:";
    private static final String VERIFIED_PREFIX = "email_verified:";
    private static final long CODE_LIMIT_TIME = 5 * 60L; // 5분 (인증번호 유효시간)
    private static final long VERIFIED_LIMIT_TIME = 10 * 60L; // 10분 (인증 완료 후 가입 가능 시간)

    private final UserRepository userRepository;
    private final SocialAccountRepository socialAccountRepository;
    private final JobBookmarkFolderRepository jobBookmarkFolderRepository;
    private final JobBookmarkRepository jobBookmarkRepository;
    private final CoverLetterRepository coverLetterRepository;
    private final CustomUserReportRepository customUserReportRepository;
    private final BlackListUserRepository blackListUserRepository;
    private final UserCreditRepository userCreditRepository;

    private final StringRedisTemplate redisTemplate;
    private final JavaMailSender mailSender;
    private final PasswordEncoder passwordEncoder;
    private final S3Service s3Service;

    @Override
    public SignupResponseDto signup(SignupRequestDto signupRequestDto) {

        String email = signupRequestDto.getEmail();
        String isVerified = redisTemplate.opsForValue().get(VERIFIED_PREFIX + email);

        if (blackListUserRepository.existsByEmail(signupRequestDto.getEmail())) {
            throw new CustomException("해당 이메일은 차단된 사용자 이메일입니다.", ErrorCode.FORBIDDEN);
        }

        if (isVerified == null || !isVerified.equals("true")) {
            throw new CustomException("이메일 인증이 완료되지 않았습니다.", ErrorCode.INVALID_PARAMETER);
        }

        if (userRepository.existsByEmail(signupRequestDto.getEmail())) {
            throw new CustomException("이미 존재하는 이메일입니다.", ErrorCode.ALREADY_EXISTS_EMAIL);  // 재검사
        }

        if (userRepository.existsByNickname(signupRequestDto.getNickname())) {
            throw new CustomException("이미 존재하는 닉네임입니다.", ErrorCode.ALREADY_EXISTS_NICKNAME);
        }

        String encodedPassword = passwordEncoder.encode(signupRequestDto.getPassword());

        User.UserBuilder userBuilder = User.builder()
                .email(signupRequestDto.getEmail())
                .password(encodedPassword)
                .nickname(signupRequestDto.getNickname())
                .userRole(UserRole.USER);

        User user = userBuilder.build();
        userRepository.save(user);

        UserCredit userCredit = UserCredit.builder()
                .user(user)
                .remainingCount(10000L)
                .build();
        userCreditRepository.save(userCredit);

        jobBookmarkFolderRepository.save(JobBookmarkFolder.builder() // 기본 이름 북마크 폴더 생성
                .user(user)
                .folderName("기본")
                .build());

        return SignupResponseDto.from(user);

    }

    @Override
    @Transactional(readOnly = true)
    public CheckDuplicateNicknameResponseDto isAvailableNickname(CheckDuplicateNicknameRequestDto checkDuplicateNicknameRequestDto) {
        boolean result = userRepository.existsByNickname(checkDuplicateNicknameRequestDto.getNickname());
        CheckDuplicateNicknameResponseDto responseDto = null;

        if (result) {
            responseDto = new CheckDuplicateNicknameResponseDto(false);
        } else {
            responseDto = new CheckDuplicateNicknameResponseDto(true);
        }

        return responseDto;
    }

    @Override
    @Transactional(readOnly = true)
    public CheckDuplicateEmailResponseDto isAvailableEmail(CheckDuplicateEmailRequestDto checkDuplicateEmailRequestDto) {

        boolean result = userRepository.existsByEmail(checkDuplicateEmailRequestDto.getEmail());
        CheckDuplicateEmailResponseDto responseDto = null;

        if (result) {
            responseDto = new CheckDuplicateEmailResponseDto(false);
        } else {
            responseDto = new CheckDuplicateEmailResponseDto(true);
        }

        return responseDto;
    }

    @Override
    @Transactional(readOnly = true)
    public void sendToEmail(SendEmailCodeRequestDto sendEmailCodeRequestDto) {
        if (userRepository.existsByEmail(sendEmailCodeRequestDto.getEmail())) {
            throw new CustomException("이미 가입된 이메일입니다.", ErrorCode.ALREADY_EXISTS_EMAIL);
        }

        String code = String.valueOf((int) (Math.random() * 899999) + 100000);
        redisTemplate.opsForValue().set(
                AUTH_CODE_PREFIX + sendEmailCodeRequestDto.getEmail(),
                code,
                Duration.ofSeconds(CODE_LIMIT_TIME)
        );

        sendEmail(sendEmailCodeRequestDto.getEmail(), code);
    }

    @Override
    public void verifiedCode(CheckEmailCodeRequestDto checkEmailCodeRequestDto) {
        String savedCode = redisTemplate.opsForValue().get(AUTH_CODE_PREFIX + checkEmailCodeRequestDto.getEmail());

        if (savedCode == null || !savedCode.equals(checkEmailCodeRequestDto.getCode())) {
            throw new CustomException("인증번호가 일치하지 않거나 만료되었습니다.", ErrorCode.INVALID_PARAMETER);
        }
        // 인증 성공 -> 기존 인증번호 삭제 -> 인증됨 상태를 10분간 기록
        redisTemplate.delete(AUTH_CODE_PREFIX + checkEmailCodeRequestDto.getEmail());
        redisTemplate.opsForValue().set(
                VERIFIED_PREFIX + checkEmailCodeRequestDto.getEmail(),
                "true",
                Duration.ofSeconds(VERIFIED_LIMIT_TIME));
    }

    @Override
    public void sendTempPasswordByEmail(TempPasswordRequestDto tempPasswordRequestDto) {

        User user = userRepository.findByEmail(tempPasswordRequestDto.getEmail())
                .orElseThrow(() -> new CustomException("해당 이메일의 유저를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        String tempPassword = UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        String encodedPassword = passwordEncoder.encode(tempPassword);
        user.updatePassword(encodedPassword);

        sendEmailWithTempPassword(user.getEmail(), tempPassword);
    }

    @Override
    public UserInfoResponseDto checkUserInfo(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("해당 유저를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        return UserInfoResponseDto.from(user);
    }

    @Override
    @Transactional(readOnly = true)
    public MyPageResponseDto getMyPageInfo(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("존재하지 않는 유저입니다.", ErrorCode.ACCESS_DENIED));

        SocialAccount socialAccount = socialAccountRepository.findByUserId(user.getId())
                .orElse(null);

        // 1. 북마크한 공고 수 (유저가 소유한 폴더 내의 모든 북마크 카운트)
        // jobBookmarkRepository.countByUserId(userId) 형태의 메서드가 있다고 가정합니다.
        long bookmarkCount = jobBookmarkRepository.countByJobBookmarkFolder_User_Id(userId);

        // 2. CustomUserReport 개수
        long reportCount = customUserReportRepository.countByUserId(userId);

        // 3. 합격률 계산
        long passedCount = coverLetterRepository.countByUserIdAndCoverLetterStatus(userId, CoverLetterStatus.PASSED);
        long failedCount = coverLetterRepository.countByUserIdAndCoverLetterStatus(userId, CoverLetterStatus.FAILED);

        double passRate = 0.0;
        long totalFinished = passedCount + failedCount;

        if (totalFinished > 0) {
            passRate = ((double) passedCount / totalFinished) * 100;
        }

        UserCredit userCredit = userCreditRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("유저 크레딧을 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        return MyPageResponseDto.from(user, socialAccount, bookmarkCount, reportCount, passRate, userCredit);
    }

    @Override
    public UpdateMyPageResponseDto updateMyPage(Long userId, MyPageUpdateRequestDto requestDto) {
        // 1. 유저 조회
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("존재하지 않는 유저입니다.", ErrorCode.ACCESS_DENIED));

        // 2. 비밀번호가 들어온 경우에만 암호화
        String encodedPassword = null;
        if (requestDto.password() != null && !requestDto.password().isBlank()) {
            encodedPassword = passwordEncoder.encode(requestDto.password());
        }

        // 3. 엔티티 업데이트 (Dirty Checking에 의해 트랜잭션 종료 시 DB 반영)
        user.updateProfile(
                requestDto.description(),
                requestDto.team(),
                requestDto.nickname(),
                encodedPassword,
                requestDto.phoneNumber()
        );
        SocialAccount socialAccount = socialAccountRepository.findByUserId(user.getId()).orElse(null);
        return UpdateMyPageResponseDto.from(user, socialAccount);
    }

    @Override
    public String updateProfileImage(Long userId, MultipartFile file) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("존재하지 않는 유저입니다.", ErrorCode.ACCESS_DENIED));

        String newImageUrl = s3Service.uploadProfileImage(file, userId);
        user.updateProfileImage(newImageUrl);

        return newImageUrl;
    }

    @Override
    public void deleteProfileImage(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("존재하지 않는 유저입니다.", ErrorCode.ACCESS_DENIED));
        user.deleteProfileImage();
    }

    private void sendEmailWithTempPassword(String toEmail, String tempPassword) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("[Baekgu] 임시 비밀번호 발급 안내");
            helper.setText("안녕하세요. 요청하신 임시 비밀번호는 <h3>" + tempPassword + "</h3> 입니다.<br>" +
                    "로그인 후 반드시 비밀번호를 변경해 주세요.", true);

            mailSender.send(message);
        } catch (MessagingException e) {
            throw new CustomException("이메일 발송에 실패했습니다.", ErrorCode.INTERNAL_SERVER_ERROR);
        }
    }

    private void sendEmail(String toEmail, String code) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setSubject("[Baekgu] 회원가입 이메일 인증번호"); // 이부분은 프론트에서 해도되긴하는디
            helper.setText("인증번호: <h3>" + code + "</h3><br>5분 내에 입력해주세요.", true);
            mailSender.send(message);
        } catch (MessagingException e) {
            throw new CustomException("이메일 발송 실패", ErrorCode.INTERNAL_SERVER_ERROR);
        }
    }


}
