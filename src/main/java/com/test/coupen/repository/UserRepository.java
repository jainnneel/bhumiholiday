package com.test.coupen.repository;

import com.test.coupen.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByEmail(String email);

    boolean existsByEmail(String email);

    /** @param role the name of a {@link com.test.coupen.entity.UserRole} */
    List<UserEntity> findByRole(String role);
}
