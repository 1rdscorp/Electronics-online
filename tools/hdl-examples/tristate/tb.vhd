-- Testbench: none, one, the other, then both drivers on
library ieee;
use ieee.std_logic_1164.all;

entity shared_bus_tb is
end entity shared_bus_tb;

architecture sim of shared_bus_tb is
  signal en_a, en_b : std_logic := '0';
  signal a          : std_logic_vector(3 downto 0) := "0101";
  signal b          : std_logic_vector(3 downto 0) := "0011";
  signal data       : std_logic_vector(3 downto 0);
  signal parity     : std_logic;
begin
  dut: entity work.shared_bus
    port map (en_a => en_a, en_b => en_b, a => a, b => b,
              data => data, parity => parity);

  stimulus: process
  begin
    wait for 10 ns;
    report "both off:  data = " & to_string(data);
    en_a <= '1';
    wait for 10 ns;
    report "A on:      data = " & to_string(data);
    en_a <= '0'; en_b <= '1';
    wait for 10 ns;
    report "B on:      data = " & to_string(data);
    en_a <= '1';
    wait for 10 ns;
    report "both on:   data = " & to_string(data);
    en_a <= '0'; en_b <= '0';
    wait for 10 ns;
    wait;
  end process;
end architecture sim;
