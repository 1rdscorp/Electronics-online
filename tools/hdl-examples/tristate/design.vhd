-- Two drivers share one 4-bit bus. A driver that is
-- switched off outputs 'Z' (high impedance).
library ieee;
use ieee.std_logic_1164.all;

entity shared_bus is
  port (
    en_a, en_b : in  std_logic;
    a, b       : in  std_logic_vector(3 downto 0);
    data       : out std_logic_vector(3 downto 0);
    parity     : out std_logic
  );
end entity shared_bus;

architecture rtl of shared_bus is
  signal bus_lines : std_logic_vector(3 downto 0);
begin
  bus_lines <= a when en_a = '1' else "ZZZZ";   -- driver A
  bus_lines <= b when en_b = '1' else "ZZZZ";   -- driver B
  data <= bus_lines;
  -- unknown bits spread: X xor 1 is X
  parity <= bus_lines(3) xor bus_lines(2)
            xor bus_lines(1) xor bus_lines(0);
end architecture rtl;
