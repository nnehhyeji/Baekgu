package ssafy.project.baekgu.auth.service.impl;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;
import ssafy.project.baekgu.auth.dto.request.LocalLoginRequestDto;
import ssafy.project.baekgu.auth.dto.response.AuthResultDto;
import ssafy.project.baekgu.auth.dto.response.GithubUserResponseDto;
import ssafy.project.baekgu.auth.dto.response.LocalLoginResponseDto;
import ssafy.project.baekgu.auth.dto.response.SocialAccountResponseDto;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.auth.service.AuthService;
import ssafy.project.baekgu.auth.service.BlackListService;
import ssafy.project.baekgu.auth.service.jwt.JwtTokenProvider;
import ssafy.project.baekgu.auth.service.jwt.RedisJwtService;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.job.entity.JobBookmarkFolder;
import ssafy.project.baekgu.job.repository.JobBookmarkFolderRepository;
import ssafy.project.baekgu.payment.entity.UserCredit;
import ssafy.project.baekgu.payment.repository.UserCreditRepository;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.entity.UserRole;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.util.*;

@Slf4j
@Transactional
@RestController
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    @Value("${github.client-id}")
    private String clientId;

    @Value("${github.client-secret}")
    private String clientSecret;

    private final UserRepository userRepository;
    private final SocialAccountRepository socialAccountRepository;
    private final JobBookmarkFolderRepository jobBookmarkFolderRepository;
    private final UserCreditRepository userCreditRepository;

    private final RestTemplate restTemplate;
    private final RedisJwtService redisJwtService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final BlackListService blackListService;
    private final AuthenticationManager authenticationManager;

    @Override
    public AuthResultDto login(LocalLoginRequestDto localLoginRequestDto, HttpServletRequest request, HttpServletResponse response) {
        User user = null;

        user = userRepository.findByEmail(localLoginRequestDto.getEmail())
                .orElseThrow(() -> new CustomException("존재하는 이메일이 없습니다.", ErrorCode.INVALID_LOGIN_CREDENTIALS));

        if (blackListService.isBlocked(user.getId())) {
            throw new CustomException("차단된 계정입니다. 관리자에게 문의하세요.", ErrorCode.FORBIDDEN);
        }

        if (!passwordEncoder.matches(localLoginRequestDto.getPassword(), user.getPassword())) {
            throw new CustomException("비밀번호가 일치하지 않습니다.", ErrorCode.INVALID_LOGIN_CREDENTIALS);
        }

        // 이 부분이, email, pwd로 토큰을 만들고
        UsernamePasswordAuthenticationToken usernamePasswordAuthenticationToken
                = new UsernamePasswordAuthenticationToken(localLoginRequestDto.getEmail(), localLoginRequestDto.getPassword());

        // 토큰을 이용해서 securityFilterChain에서 검사를해서 만들고
        Authentication authentication = authenticationManager.authenticate(usernamePasswordAuthenticationToken);

        String ip = jwtTokenProvider.getIpFromRequest(request);
        // 아래에서 토큰을 authentication 기반으로 만든다,
        String accessToken = jwtTokenProvider.createAccessToken(authentication, ip);
        String refreshToken = jwtTokenProvider.createRefreshToken(authentication, ip);

        CustomUserDetails customUserDetails = (CustomUserDetails) authentication.getPrincipal();
        redisJwtService.save(customUserDetails.getUserId(), refreshToken, ip); // redist에 rt저장

        user = userRepository.findById(((CustomUserDetails) authentication.getPrincipal()).getUserId())
                .orElseThrow(() -> new CustomException("해당 유저가 존재하지 않습니다", ErrorCode.ACCESS_DENIED));

        SocialAccountResponseDto socialAccountResponseDto = socialAccountRepository.findByUserId(user.getId())
                .map(SocialAccountResponseDto::from)
                .orElse(null);

        return AuthResultDto.builder()
                .localLoginResponseDto(LocalLoginResponseDto.from(user))
                .socialAccountResponseDto(socialAccountResponseDto)
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .build();
    }

    @Override
    public void logout(Long userId) {
        redisJwtService.delete(userId);
    }

    // 1. OAuth 로그인 로직 수정
    @Transactional
    @Override
    public AuthResultDto oauthLogin(String provider, String code,
                                    HttpServletRequest request,
                                    HttpServletResponse response,
                                    Long currentUserId) {

        String githubAccessToken = fetchGithubToken(code);
        GithubUserResponseDto githubInfo = fetchGithubUserInfo(githubAccessToken);
        String githubEmail = githubInfo.getEmail();


        if (currentUserId != null) {
            User currentUser = userRepository.findById(currentUserId)
                    .orElseThrow(() -> new CustomException("유저를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

            Optional<SocialAccount> existingSocial = socialAccountRepository
                    .findByProviderAndProviderUser("GITHUB", githubInfo.getId());

            if (existingSocial.isPresent() && !existingSocial.get().getUser().getId().equals(currentUserId)) {
                throw new CustomException("이미 다른 계정에 연동된 GitHub 계정입니다.", ErrorCode.ACCESS_DENIED);
            }

            // 현재 유저에 깃허브 계정 연동
            SocialAccount socialAccount = linkSocialAccount(currentUser, githubInfo, githubAccessToken);
            currentUser.updateUserToGithubUser(UserRole.GIT_USER);

            Authentication auth = createAuthentication(currentUser);
            String ip = jwtTokenProvider.getIpFromRequest(request);
            String accessToken = jwtTokenProvider.createAccessToken(auth, ip);
            String refreshToken = jwtTokenProvider.createRefreshToken(auth, ip);

            redisJwtService.save(currentUser.getId(), refreshToken, ip);

            return AuthResultDto.builder()
                    .localLoginResponseDto(LocalLoginResponseDto.from(currentUser))
                    .socialAccountResponseDto(SocialAccountResponseDto.from(socialAccount))
                    .accessToken(accessToken)
                    .refreshToken(refreshToken)
                    .build();
        }

        // Case 2: 로그인 안 된 상태에서 OAuth 로그인
        // 2-1: 깃허브 계정이 이미 연동된 유저가 있는지 확인
        Optional<SocialAccount> existingSocialAccount = socialAccountRepository
                .findByProviderAndProviderUser("GITHUB", githubInfo.getId());

        User user;
        if (existingSocialAccount.isPresent()) {
            // 이미 연동된 유저로 로그인
            user = userRepository.findByEmail(githubEmail)
                    .orElse(null);
//                    .orElseGet(() -> registerNewUser(githubInfo));

            SocialAccount socialAccount = socialAccountRepository.findByUserId(user.getId()).
                    orElseThrow();
            socialAccount.updateAccessToken(githubAccessToken);
            user = existingSocialAccount.get().getUser();
        } else {
            // 2-2: 깃허브 이메일로 가입된 유저가 있는지 확인
            user = userRepository.findByEmail(githubEmail)
                    .orElseGet(() -> registerNewUser(githubInfo));

            // 소셜 계정 연동
            linkSocialAccount(user, githubInfo, githubAccessToken);
            user.updateUserToGithubUser(UserRole.GIT_USER);
        }

        if (blackListService.isBlocked(user.getId())) {
            throw new CustomException("차단된 계정입니다.", ErrorCode.FORBIDDEN);
        }

        // JWT 발급
        Authentication auth = createAuthentication(user);
        String ip = jwtTokenProvider.getIpFromRequest(request);
        String accessToken = jwtTokenProvider.createAccessToken(auth, ip);
        String refreshToken = jwtTokenProvider.createRefreshToken(auth, ip);

        redisJwtService.save(user.getId(), refreshToken, ip);

        SocialAccountResponseDto socialAccountResponseDto = socialAccountRepository
                .findByUserId(user.getId())
                .map(SocialAccountResponseDto::from)
                .orElse(null);

        return AuthResultDto.builder()
                .localLoginResponseDto(LocalLoginResponseDto.from(user))
                .socialAccountResponseDto(socialAccountResponseDto)
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .build();
    }
    // 1. GitHub Access Token 획득
    private String fetchGithubToken(String code) {
        String url = "https://github.com/login/oauth/access_token";

        HttpHeaders headers = new HttpHeaders();
        headers.setAccept(Collections.singletonList(MediaType.APPLICATION_JSON));

        Map<String, String> body = new HashMap<>();
        body.put("client_id", clientId);
        body.put("client_secret", clientSecret);
        body.put("code", code);

        HttpEntity<Map<String, String>> entity = new HttpEntity<>(body, headers);

        // GitHub 응답에서 access_token만 추출
        Map<String, String> response = restTemplate.postForObject(url, entity, Map.class);
        if (response == null || response.get("access_token") == null) {
            throw new CustomException("GitHub 토큰 발급에 실패했습니다.", ErrorCode.INVALID_TOKEN);
        }
        System.out.println(response.get("access_token"));
        return response.get("access_token");
    }

    // 2. GitHub 유저 정보 조회 (이메일 비공개 대응 로직 포함)
    private GithubUserResponseDto fetchGithubUserInfo(String accessToken) {
        String url = "https://api.github.com/user";

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);

        HttpEntity<Void> entity = new HttpEntity<>(headers);
        GithubUserResponseDto info = restTemplate.exchange(url, HttpMethod.GET, entity, GithubUserResponseDto.class).getBody();

        // [중요] GitHub 이메일이 null(비공개)인 경우 전용 API로 다시 가져옴
        if (info != null && info.getEmail() == null) {
            String primaryEmail = fetchGithubPrimaryEmail(accessToken);
            info.updateEmail(primaryEmail);
        }

        return info;
    }

    // 2-1. 비공개 이메일 강제 획득 API
    private String fetchGithubPrimaryEmail(String accessToken) {
        String url = "https://api.github.com/user/emails";
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        HttpEntity<Void> entity = new HttpEntity<>(headers);

        ResponseEntity<List> response = restTemplate.exchange(url, HttpMethod.GET, entity, List.class);
        List<Map<String, Object>> emails = response.getBody();

        return (String) emails.stream()
                .filter(e -> (boolean) e.get("primary") && (boolean) e.get("verified"))
                .findFirst()
                .map(e -> e.get("email"))
                .orElseThrow(() -> new CustomException("인증된 GitHub 이메일이 없습니다.", ErrorCode.INVALID_TOKEN));
    }

    // 3. 신규 유저 등록 (이메일이 반드시 포함됨)
    private User registerNewUser(GithubUserResponseDto info) {
        User newUser = User.builder()
                .email(info.getEmail()) // 확보된 이메일 사용
                .nickname(info.getLogin())
                .password("")
                .providerType(true) // 소셜 가입 여부
                .userRole(UserRole.GIT_USER) // GIT_USER 권한 부여
                .profileImage(info.getAvatarUrl())
                .build();

        User savedUser = userRepository.save(newUser);

        jobBookmarkFolderRepository.save(JobBookmarkFolder.builder()
                .user(savedUser)
                .folderName("기본")
                .build());

        UserCredit userCredit = UserCredit.builder()
                .remainingCount(10000L)
                .user(newUser)
                .build();
        userCreditRepository.save(userCredit);

        return userRepository.save(newUser);
    }

    // 4. 소셜 계정 연동
    private SocialAccount linkSocialAccount(User user, GithubUserResponseDto info, String githubAccessToken) {
        SocialAccount socialAccount = socialAccountRepository.findByUserIdAndProvider(user.getId(), "GITHUB")
                .orElseGet(() -> SocialAccount.builder()
                        .user(user)
                        .provider("GITHUB")
                        .providerUser(info.getId())
                        .githubUrl(info.getHtmlUrl())
                        .build());

        // 매 로그인마다 최신 토큰과 프로필 정보를 업데이트해줍니다.
        socialAccount.updateAccessToken(githubAccessToken);
        return socialAccountRepository.save(socialAccount);
    }

    // 5. 시큐리티 인증 객체 생성
    private Authentication createAuthentication(User user) {
        Collection<GrantedAuthority> authorities = Collections.singletonList(
                new SimpleGrantedAuthority(user.getUserRole().name())
        );
        CustomUserDetails customUserDetails = new CustomUserDetails(user.getId(), user.getEmail(), "", authorities);
        return new UsernamePasswordAuthenticationToken(customUserDetails, null, authorities);
    }

}
