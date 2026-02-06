package ssafy.project.baekgu.auth.service;

import ssafy.project.baekgu.user.entity.User;

public interface BlackListService {

    void reportInvalidAccess(User user);

    boolean isBlocked(Long userId);

    void logUserActivity(User user);

}
