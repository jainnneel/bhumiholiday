package com.test.coupen.service;

import com.test.coupen.CoupenRequestDto;
import com.test.coupen.CoupenUpdateRequestDto;
import com.test.coupen.entity.CoupenEntity;
import com.test.coupen.entity.DiscountType;
import com.test.coupen.entity.RangeEntity;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.repository.CoupenRepository;
import com.test.coupen.repository.RangeRepository;
import com.test.coupen.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Component
public class CoupenService {

    @Autowired
    CoupenRepository coupenRepository;

    @Autowired
    RangeRepository rangeRepository;

    @Autowired
    UserRepository userRepository;

    public CoupenEntity saveCoupen(CoupenRequestDto requestDto){
        String code = requestDto.getCoupenCode().toLowerCase(Locale.ROOT);
        requireUnusedCode(code, null);
        link(requestDto.getOwnerEmail() == null ? "" : requestDto.getOwnerEmail(), code, code);
        CoupenEntity coupen = new CoupenEntity();
        List<RangeEntity> ranges = getRangesCreate(requestDto.getRangeDiscounts(), coupen);
        coupen.setCoupenCode(requestDto.getCoupenCode());
        coupen.setDiscountType(requestDto.getDiscountType());
        if (Objects.equals(requestDto.getDiscountType(), DiscountType.FLAT) || Objects.equals(requestDto.getDiscountType(), DiscountType.CONVENANCE_FEE)){
            coupen.setFixPercentage(requestDto.getFixPercentage());
            coupen.setMaxDiscount(requestDto.getMaxDiscount());
            coupen.setMinAmount(requestDto.getMinAmount());
            if (Objects.equals(requestDto.getDiscountType(), DiscountType.CONVENANCE_FEE)) {
                coupen.setConvenanceFee(requestDto.getConvenanceFee());
            }
        }
        coupenRepository.save(coupen);
        if(Objects.equals(requestDto.getDiscountType(), DiscountType.RANGE)){
            rangeRepository.saveAll(ranges);
            coupen.setRangeDiscounts(ranges);
        }
        return coupen;
    }

    public CoupenEntity updateCoupen(Long coupenId, CoupenUpdateRequestDto requestDto){
        String code = requestDto.getCoupenCode().toLowerCase(Locale.ROOT);
        requireUnusedCode(code, coupenId);
        link(requestDto.getOwnerEmail(), coupenRepository.findById(coupenId).map(CoupenEntity::getCoupenCode).orElse(code), code);
        CoupenEntity coupen = new CoupenEntity();
        coupen.setCoupenId(coupenId);
        coupen.setCoupenCode(requestDto.getCoupenCode());
        coupen.setDiscountType(requestDto.getDiscountType());
        if (Objects.equals(requestDto.getDiscountType(), DiscountType.FLAT) || Objects.equals(requestDto.getDiscountType(), DiscountType.CONVENANCE_FEE)){
            coupen.setFixPercentage(requestDto.getFixPercentage());
            coupen.setMaxDiscount(requestDto.getMaxDiscount());
            coupen.setMinAmount(requestDto.getMinAmount());
            if (Objects.equals(requestDto.getDiscountType(), DiscountType.CONVENANCE_FEE)) {
                coupen.setConvenanceFee(requestDto.getConvenanceFee());
            }
        }
        if(Objects.equals(requestDto.getDiscountType(), DiscountType.RANGE)){
            List<RangeEntity> list = requestDto.getRangeDiscounts().stream()
                    .map(dto -> {
                        RangeEntity rangeEntity = dto.getId() == null ? new RangeEntity() : rangeRepository.findById(dto.getId()).orElse(new RangeEntity());
                        rangeEntity.setFrom(dto.getFrom());
                        rangeEntity.setTo(dto.getTo());
                        rangeEntity.setValue(dto.getValue());
                        rangeEntity.setCoupen(coupen);
                        return rangeRepository.save(rangeEntity);
                    }).toList();

            coupen.setRangeDiscounts(list);
        }

        return coupenRepository.save(coupen);
    }

    public boolean deleteCoupen(Long id){
        try {
            coupenRepository.deleteById(id);
            return true;
        } catch (Exception e){
            e.printStackTrace();
            return false;
        }
    }

    private List<RangeEntity> getRangesCreate(List<CoupenRequestDto.RangeDto> rangeDiscounts, CoupenEntity coupen) {
        if (Objects.isNull(rangeDiscounts)) {
            return List.of();
        }
        return rangeDiscounts.stream().map(rangeDto -> {
            RangeEntity rangeEntity = new RangeEntity();
            rangeEntity.setFrom(rangeDto.getFrom());
            rangeEntity.setTo(rangeDto.getTo());
            rangeEntity.setValue(rangeDto.getValue());
            rangeEntity.setCoupen(coupen);
            return rangeEntity;
        }).toList();
    }

    private List<RangeEntity> getRangesUpdate(List<CoupenUpdateRequestDto.RangeDto> rangeDiscounts, CoupenEntity coupen) {
        return rangeDiscounts.stream().map(rangeDto -> {
            RangeEntity rangeEntity = new RangeEntity();
            rangeEntity.setId(rangeDto.getId());
            rangeEntity.setFrom(rangeDto.getFrom());
            rangeEntity.setTo(rangeDto.getTo());
            rangeEntity.setValue(rangeDto.getValue());
            return rangeEntity;
        }).toList();
    }

    public CoupenEntity getCoupen(Long coupenId) {
        return coupenRepository.findById(coupenId).get();
    }

    /** For the admin, with the customer each personal coupon belongs to. */
    public List<CoupenEntity> getCoupens() {
        Map<String, String> owners = userRepository.findCouponOwners().stream().collect(Collectors.toMap(
                owner -> owner.getCode().toLowerCase(Locale.ROOT), UserRepository.CouponOwner::getEmail, (a, b) -> a + ", " + b));
        List<CoupenEntity> coupens = coupenRepository.findAll();
        coupens.forEach(coupen -> coupen.setOwnerEmail(owners.get(coupen.getCoupenCode())));
        return coupens;
    }

    public Optional<CoupenEntity> getCoupenByCoupenCode(String coupenName) {
        return coupenRepository.findByCoupenCode(coupenName.toLowerCase()).stream().findFirst();
    }

    /**
     * Whether this customer can use a code. A coupon that was given to a customer works for that
     * customer only; any other coupon works for everyone who signed in. The search reads the word
     * "null" as "no coupon".
     */
    public boolean isUsableBy(String email, String code) {
        if (code == null || code.isBlank() || "null".equalsIgnoreCase(code.trim())) {
            return false;
        }
        String typed = code.trim();
        return getCoupenByCoupenCode(typed).isPresent()
                && (!userRepository.existsByCoupenCodeIgnoreCase(typed)
                || userRepository.existsByEmailAndCoupenCodeIgnoreCase(email, typed));
    }

    private void requireUnusedCode(String code, Long coupenId) {
        if (coupenRepository.findByCoupenCode(code).stream().anyMatch(other -> !Objects.equals(other.getCoupenId(), coupenId))) {
            throw new IllegalArgumentException("Another coupon has this code.");
        }
    }

    /**
     * Says whose coupon this is. Runs before the coupon is saved: if saving fails, the code is
     * closed to others rather than open to everyone.
     *
     * @param ownerEmail null to leave it with the customer who has it, empty for every customer
     */
    private void link(String ownerEmail, String oldCode, String code) {
        // First everything that can refuse, so that a refusal changes nothing.
        UserEntity owner = ownerEmail == null || ownerEmail.isBlank() ? null : requireOwner(ownerEmail, oldCode);
        List<UserEntity> before = userRepository.findByCoupenCodeIgnoreCase(oldCode);
        if (ownerEmail == null) {
            setCode(before, code);
            return;
        }
        setCode(before.stream().filter(user -> owner == null || !user.getId().equals(owner.getId())).toList(), null);
        if (owner != null) {
            setCode(List.of(owner), code);
        }
    }

    private UserEntity requireOwner(String email, String code) {
        UserEntity owner = userRepository.findByEmail(email.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new IllegalArgumentException("No customer account has this email."));
        String current = owner.getCoupenCode();
        // One coupon per customer. Replacing it would leave the old one open to everyone.
        if (current != null && !current.equalsIgnoreCase(code) && getCoupenByCoupenCode(current).isPresent()) {
            throw new IllegalArgumentException("This customer already has the coupon " + current.toUpperCase(Locale.ROOT)
                    + ". Change that one, or delete it first.");
        }
        return owner;
    }

    private void setCode(List<UserEntity> users, String code) {
        users.forEach(user -> user.setCoupenCode(code));
        userRepository.saveAll(users);
    }
}
