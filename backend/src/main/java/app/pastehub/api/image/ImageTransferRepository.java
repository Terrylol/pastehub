package app.pastehub.api.image;
import java.time.Instant; import java.util.*; import org.springframework.data.jpa.repository.JpaRepository; import org.springframework.data.jpa.repository.Lock; import org.springframework.data.jpa.repository.Query; import org.springframework.data.repository.query.Param; import jakarta.persistence.LockModeType;
interface ImageTransferRepository extends JpaRepository<ImageTransfer,String>{ Optional<ImageTransfer> findByPickupCode(String code); List<ImageTransfer> findByExpiresAtLessThanEqual(Instant now);
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select t from ImageTransfer t where t.id = :id") Optional<ImageTransfer> findByIdForUpdate(@Param("id") String id); }
