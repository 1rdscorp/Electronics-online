-- Moore state machine that spots the bit pattern 1-0-1
-- in a serial input. Overlaps count: 10101 holds two.
library ieee;
use ieee.std_logic_1164.all;

entity detect101 is
  port (
    clk, rst, x : in  std_logic;
    found       : out std_logic
  );
end entity detect101;

architecture rtl of detect101 is
  type state_t is (IDLE, GOT1, GOT10, GOT101);
  signal state : state_t;
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        state <= IDLE;
      else
        case state is
          when IDLE =>
            if x = '1' then state <= GOT1; end if;
          when GOT1 =>
            if x = '0' then state <= GOT10; end if;
          when GOT10 =>
            if x = '1' then state <= GOT101;
            else state <= IDLE; end if;
          when GOT101 =>
            if x = '1' then state <= GOT1;
            else state <= GOT10; end if;
        end case;
      end if;
    end if;
  end process;

  -- Moore output: depends on the state only
  found <= '1' when state = GOT101 else '0';
end architecture rtl;
