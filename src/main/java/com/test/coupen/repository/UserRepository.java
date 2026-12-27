package com.test.coupen.repository;

import com.test.coupen.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<UserEntity, Long> {

    Optional<UserEntity> findByEmail(String email);

    boolean existsByEmail(String email);

    /** Whether this coupon was given to one customer. */
    boolean existsByCoupenCodeIgnoreCase(String coupenCode);

    boolean existsByEmailAndCoupenCodeIgnoreCase(String email, String coupenCode);

    List<UserEntity> findByCoupenCodeIgnoreCase(String coupenCode);

    interface CouponOwner {
        String getCode();

        String getEmail();
    }

    @Query("SELECT u.coupenCode AS code, u.email AS email FROM UserEntity u WHERE u.coupenCode <> ''")
    List<CouponOwner> findCouponOwners();

    /** @param role the name of a {@link com.test.coupen.entity.UserRole} */
    List<UserEntity> findByRole(String role);
}
