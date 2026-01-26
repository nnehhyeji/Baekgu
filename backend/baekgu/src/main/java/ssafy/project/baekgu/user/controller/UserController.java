package ssafy.project.baekgu.user.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.user.dto.request.SignupRequestDto;
import ssafy.project.baekgu.user.dto.response.SignupResponseDto;
import ssafy.project.baekgu.user.service.UserService;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/users/")
public class UserController {

    private final UserService userService;

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public SuccessResponse signup(@RequestBody @Valid SignupRequestDto signupRequestDto) {
        SignupResponseDto signupResponseDto = userService.signup(signupRequestDto);
        return SuccessResponse.success("회원가입 성공", signupResponseDto);
    }
}
